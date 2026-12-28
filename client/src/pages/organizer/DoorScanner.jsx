import { useEffect, useRef, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { Html5QrcodeScanner } from "html5-qrcode";
import {
  ScanLine,
  CheckCircle2,
  XCircle,
  ArrowLeft,
  Camera,
  Keyboard,
  Download,
  Search,
  X,
  Lock,
} from "lucide-react";
import { useToast } from "../../context/ToastContext";
import api, { errMsg } from "../../api/client";
import {
  PageHeader,
  StatusBadge,
  Spinner,
  LoadingGrid,
  ConfirmButton,
} from "../../components/ui";
import { downloadCsv, fmtDateTime, slugify } from "../../utils/format";

export default function DoorScanner() {
  const { eventId } = useParams();
  const toast = useToast();

  const [event, setEvent] = useState(null);
  const [attendees, setAttendees] = useState([]);
  const [loading, setLoading] = useState(true);

  const [manualToken, setManualToken] = useState("");
  const [scanning, setScanning] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [manualBusyId, setManualBusyId] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [lastScanResult, setLastScanResult] = useState(null);
  const scannerRef = useRef(null);
  const processingRef = useRef(false);
  const lastScannedRef = useRef({ token: "", at: 0 });

  async function loadData(silent = false) {
    try {
      if (!silent) setLoading(true);
      const [eventRes, rosterRes] = await Promise.all([
        api.get(`/bookings/${eventId}`),
        api.get(`/events/${eventId}/registrations`),
      ]);
      setEvent(eventRes.data.booking);
      setAttendees(rosterRes.data.registrations || []);
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      if (!silent) setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, [eventId]);

  async function handleVerifyToken(tokenToVerify, { fromCamera = false } = {}) {
    const token = String(tokenToVerify || "").trim();
    if (!token || processingRef.current) return;

    if (fromCamera) {
      const now = Date.now();
      if (lastScannedRef.current.token === token && now - lastScannedRef.current.at < 3000) {
        return;
      }
      lastScannedRef.current = { token, at: now };
    }

    processingRef.current = true;
    setProcessing(true);
    try {
      const res = await api.post(`/events/${eventId}/checkin`, {
        qrToken: token,
      });
      const reg = res.data.registration;
      setLastScanResult({
        success: true,
        message: "Entry granted! Attendance verified.",
        student: reg.studentId,
        checkedInAt: reg.checkedInAt,
      });
      toast.success(`Check-in verified for ${reg.studentId?.name || "Student"}!`);
      setManualToken("");
      await loadData(true);
    } catch (err) {
      const errorMsg = errMsg(err);
      const isDuplicate = err.response?.status === 409;
      setLastScanResult({
        success: false,
        isDuplicate,
        message: errorMsg,
        checkedInAt: err.response?.data?.checkedInAt,
        student: err.response?.data?.student,
      });
      if (isDuplicate) {
        toast.error("DUPLICATE SCAN BLOCKED: Ticket already used!");
      } else {
        toast.error(errorMsg);
      }
    } finally {
      processingRef.current = false;
      setProcessing(false);
    }
  }

  async function handleManualCheckIn(registration) {
    if (!registration?._id || processing || manualBusyId) return;
    setManualBusyId(registration._id);
    try {
      const res = await api.post(
        `/events/${eventId}/registrations/${registration._id}/manual-checkin`,
        { reason: "Manual door override (QR unavailable)" }
      );
      const reg = res.data.registration;
      setLastScanResult({
        success: true,
        isManual: true,
        message: "Manual override recorded and audit-logged.",
        student: reg.studentId,
        checkedInAt: reg.checkedInAt,
      });
      toast.success(`Manual check-in verified for ${reg.studentId?.name || "Student"}!`);
      await loadData(true);
    } catch (err) {
      const errorMsg = errMsg(err);
      const isDuplicate = err.response?.status === 409;
      setLastScanResult({
        success: false,
        isDuplicate,
        message: errorMsg,
        checkedInAt: err.response?.data?.checkedInAt,
        student: err.response?.data?.student,
      });
      toast.error(isDuplicate ? "Student is already checked in!" : errorMsg);
    } finally {
      setManualBusyId(null);
    }
  }

  useEffect(() => {
    if (!scanning) return;
    const scanner = new Html5QrcodeScanner(
      "qr-reader",
      { fps: 10, qrbox: { width: 250, height: 250 } },
      false
    );
    scannerRef.current = scanner;

    scanner.render(
      (decodedText) => {
        handleVerifyToken(decodedText, { fromCamera: true });
      },
      () => {}
    );

    return () => {
      if (scannerRef.current) {
        scannerRef.current.clear().catch(console.error);
      }
    };
  }, [scanning, eventId]);

  const checkedInCount = attendees.filter((a) => a.status === "CHECKED_IN").length;
  const confirmedCount = attendees.filter((a) => a.status === "CONFIRMED").length;
  const noShowCount = attendees.filter((a) => a.status === "NO_SHOW").length;
  const isClosed = Boolean(event && event.status !== "APPROVED_OPEN");
  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredAttendees = normalizedQuery
    ? attendees.filter((a) => {
        const name = (a.studentId?.name || "").toLowerCase();
        const email = (a.studentId?.email || "").toLowerCase();
        const dept = (a.studentId?.department || "").toLowerCase();
        return (
          name.includes(normalizedQuery) ||
          email.includes(normalizedQuery) ||
          dept.includes(normalizedQuery)
        );
      })
    : attendees;
  const canManualCheckIn = event?.status === "APPROVED_OPEN";

  function handleExportAttendanceCsv() {
    const records = attendees.filter((a) => a.status === "CHECKED_IN");

    if (records.length === 0) {
      toast.warn("No checked-in attendees to export yet.");
      return;
    }

    const headers = [
      "Event",
      "Club",
      "Venue",
      "Student Name",
      "Email",
      "Department",
      "Status",
      "Registered At",
      "Check-In Time",
    ];
    const rows = records.map((a) => [
      event?.title || "",
      event?.clubName || "",
      event?.venueId?.name || "",
      a.studentId?.name || "",
      a.studentId?.email || "",
      a.studentId?.department || "",
      a.status,
      a.createdAt ? new Date(a.createdAt).toLocaleString("en-IN") : "",
      a.checkedInAt ? new Date(a.checkedInAt).toLocaleString("en-IN") : "",
    ]);

    downloadCsv(`${slugify(event?.title || "event")}-duty-leave-attendance.csv`, headers, rows);
    toast.success(
      `Exported ${records.length} checked-in ${
        records.length === 1 ? "record" : "records"
      } to CSV.`
    );
  }

  return (
    <div>
      <div className="mb-4">
        <Link
          to="/my-events"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 transition hover:text-zinc-100"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to My Events
        </Link>
      </div>

      <PageHeader
        eyebrow={isClosed ? "Attendance" : "Check-In"}
        title={isClosed ? "Final Attendance Roster" : "Door QR Check-In"}
        subtitle={
          event
            ? isClosed
              ? `Read-only attendance record for "${event.title}" (${event.clubName}) at ${event.venueId?.name || "Campus Venue"}.`
              : `Scanning entrance for "${event.title}" (${event.clubName}) at ${event.venueId?.name || "Campus Venue"}.`
            : "Door entrance scanner"
        }
      />

      {loading ? (
        <LoadingGrid count={2} className="h-64" />
      ) : (
        <div className="grid gap-7 lg:grid-cols-2">
          {/* Left Column */}
          <div className="space-y-6">
            {isClosed ? (
              <div className="glass p-6">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <h3 className="flex items-center gap-2 text-sm font-semibold text-zinc-100">
                    <Lock className="h-4 w-4 text-zinc-400" /> Check-In Closed
                  </h3>
                  <StatusBadge status={event.status} />
                </div>
                <p className="text-xs leading-relaxed text-zinc-400">
                  Door QR scanning and manual overrides are locked because this event is no longer
                  open. You can still search the final attendee list and export the Duty Leave
                  attendance CSV on the right.
                </p>
              </div>
            ) : (
              <div className="glass p-6">
                <div className="mb-4 flex items-center justify-between">
                  <h3 className="flex items-center gap-2 text-sm font-semibold text-zinc-100">
                    <ScanLine className="h-4 w-4 text-amber-400" /> Door Entrance Terminal
                  </h3>
                  <button
                    onClick={() => setScanning(!scanning)}
                    className={`btn btn-sm ${scanning ? "btn-danger" : "btn-primary"}`}
                  >
                    <Camera className="h-3.5 w-3.5" />
                    {scanning ? "Stop Camera" : "Start Camera"}
                  </button>
                </div>

                {scanning && (
                  <div className="mb-6 rounded-xl border border-zinc-800 bg-carbon-950 p-4">
                    <div id="qr-reader" className="w-full" />
                  </div>
                )}

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleVerifyToken(manualToken);
                  }}
                  className="space-y-3"
                >
                  <label className="label flex items-center gap-1.5">
                    <Keyboard className="h-3.5 w-3.5 text-zinc-500" />
                    Manual QR Token Verification
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      className="input font-mono text-xs"
                      placeholder="Paste QR token or scan..."
                      value={manualToken}
                      onChange={(e) => setManualToken(e.target.value)}
                    />
                    <button
                      type="submit"
                      disabled={!manualToken.trim() || processing}
                      className="btn btn-primary shrink-0 px-5"
                    >
                      {processing ? <Spinner /> : "Verify"}
                    </button>
                  </div>
                </form>

                {lastScanResult && (
                  <div
                    className={`mt-6 animate-fade-up rounded-xl border p-4 text-sm ${
                      lastScanResult.success
                        ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-200"
                        : "border-rose-500/35 bg-rose-500/10 text-rose-200"
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      {lastScanResult.success ? (
                        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
                      ) : (
                        <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" />
                      )}
                      <div>
                        <h4 className="text-sm font-bold text-zinc-100">
                          {lastScanResult.success
                            ? lastScanResult.isManual
                              ? "Manual Override Verified"
                              : "Check-In Verified"
                            : lastScanResult.isDuplicate
                            ? "Duplicate Scan Blocked"
                            : "Verification Failed"}
                        </h4>
                        <p className="mt-0.5 text-xs">{lastScanResult.message}</p>

                        {lastScanResult.student && (
                          <div className="mt-3 space-y-1 rounded-lg border border-zinc-800 bg-carbon-950 p-3 text-xs text-zinc-300">
                            <p>
                              <span className="text-zinc-500">Student:</span>{" "}
                              <span className="font-semibold text-zinc-100">
                                {lastScanResult.student.name}
                              </span>{" "}
                              ({lastScanResult.student.email})
                            </p>
                            <p>
                              <span className="text-zinc-500">Department:</span>{" "}
                              {lastScanResult.student.department}
                            </p>
                            {lastScanResult.checkedInAt && (
                              <p>
                                <span className="text-zinc-500">Checked In:</span>{" "}
                                {fmtDateTime(lastScanResult.checkedInAt)}
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="sym-grid grid-cols-2">
              <div className="bg-carbon-900 p-5 text-center">
                <span className="text-xs font-medium text-zinc-400">Checked In</span>
                <p className="mt-2 font-display text-3xl font-bold text-emerald-400 tabular-nums">
                  {checkedInCount}
                </p>
                <p className="mt-1 text-[11px] text-zinc-500">Verified entries</p>
              </div>

              {isClosed ? (
                <div className="bg-carbon-900 p-5 text-center">
                  <span className="text-xs font-medium text-zinc-400">No-Shows</span>
                  <p className="mt-2 font-display text-3xl font-bold text-rose-400 tabular-nums">
                    {noShowCount}
                  </p>
                  <p className="mt-1 text-[11px] text-zinc-500">Unscanned on close</p>
                </div>
              ) : (
                <div className="bg-carbon-900 p-5 text-center">
                  <span className="text-xs font-medium text-zinc-400">Pending Arrival</span>
                  <p className="mt-2 font-display text-3xl font-bold text-amber-300 tabular-nums">
                    {confirmedCount}
                  </p>
                  <p className="mt-1 text-[11px] text-zinc-500">Unscanned tickets</p>
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Attendee Roster */}
          <div className="glass flex h-[580px] flex-col p-6">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 pb-4">
              <div>
                <h3 className="text-sm font-semibold text-zinc-100">
                  {isClosed ? "Final Attendee Roster" : "Live Attendee Roster"}
                </h3>
                <p className="mt-0.5 text-xs text-zinc-400">
                  {attendees.length} total {attendees.length === 1 ? "registration" : "registrations"} ·{" "}
                  <span className="font-mono font-semibold text-emerald-400">
                    {checkedInCount} / {attendees.length} scanned
                  </span>
                </p>
              </div>
              <button
                type="button"
                onClick={handleExportAttendanceCsv}
                disabled={checkedInCount === 0}
                className="btn btn-ghost btn-sm"
                title="Download Duty Leave CSV of verified checked-in students"
              >
                <Download className="h-3.5 w-3.5 text-emerald-400" /> Export Attendance CSV
              </button>
            </div>

            <div className="relative mb-3">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search attendee by name, email, or department..."
                className="input py-2 pl-9 pr-8 text-xs"
                aria-label="Search attendee roster"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-zinc-500 transition hover:text-zinc-200"
                  aria-label="Clear attendee search"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="flex-1 space-y-2 overflow-y-auto pr-1">
              {attendees.length === 0 ? (
                <div className="flex h-full items-center justify-center text-xs text-zinc-500">
                  No registered attendees yet
                </div>
              ) : filteredAttendees.length === 0 ? (
                <div className="flex h-full items-center justify-center text-xs text-zinc-500">
                  No attendees match &ldquo;{searchQuery.trim()}&rdquo;
                </div>
              ) : (
                filteredAttendees.map((a) => {
                  const isConfirmed = a.status === "CONFIRMED";
                  const isRowBusy = manualBusyId === a._id;

                  return (
                    <div
                      key={a._id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-zinc-800 bg-carbon-950/70 p-3 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-zinc-100">
                          {a.studentId?.name || "Student"}
                        </p>
                        <p className="truncate text-[11px] text-zinc-400">
                          {a.studentId?.email} · {a.studentId?.department}
                        </p>
                        {a.checkedInAt && (
                          <p className="mt-0.5 font-mono text-[10.5px] text-zinc-500">
                            Checked in {fmtDateTime(a.checkedInAt)}
                          </p>
                        )}
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-1.5">
                        <StatusBadge status={a.status} />
                        {isConfirmed && canManualCheckIn && (
                          <ConfirmButton
                            onConfirm={() => handleManualCheckIn(a)}
                            confirmLabel="Confirm?"
                            armedRingClass="ring-amber-400/60"
                            disabled={processing || Boolean(manualBusyId)}
                            className="btn btn-ghost btn-sm px-2.5 py-1 text-[11px]"
                          >
                            {isRowBusy ? (
                              <span className="inline-flex items-center gap-1">
                                <Spinner className="h-3 w-3" /> Saving...
                              </span>
                            ) : (
                              "Manual Check-In"
                            )}
                          </ConfirmButton>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
