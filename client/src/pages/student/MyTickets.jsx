import { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import {
  Ticket,
  Download,
  Building2,
  Clock,
  CheckCircle2,
  Hourglass,
  Maximize2,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import api, { errMsg } from "../../api/client";
import {
  PageHeader,
  StatusBadge,
  EmptyState,
  LoadingGrid,
  Modal,
  ConfirmButton,
  Spinner,
} from "../../components/ui";
import { fmtDateTime, fmtRange } from "../../utils/format";

export default function MyTickets() {
  const { user } = useAuth();
  const toast = useToast();

  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [downloadingId, setDownloadingId] = useState(null);
  const [cancellingId, setCancellingId] = useState(null);

  async function loadTickets() {
    try {
      setLoading(true);
      const res = await api.get("/registrations/me");
      setTickets(res.data.registrations || []);
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadTickets();
  }, []);

  async function handleCancel(regId) {
    setCancellingId(regId);
    try {
      await api.patch(`/registrations/${regId}/cancel`);
      toast.info("Registration cancelled. Any waitlisted student has been auto-promoted.");
      await loadTickets();
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setCancellingId(null);
    }
  }

  async function handleDownloadCert(ticket) {
    setDownloadingId(ticket._id);
    try {
      const res = await api.get(`/registrations/${ticket._id}/certificate`, {
        responseType: "blob",
      });
      const blob = new Blob([res.data], { type: "application/pdf" });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute(
        "download",
        `Certificate-${ticket.eventId?.title?.replace(/[^a-zA-Z0-9_-]+/g, "_") || "Event"}.pdf`
      );
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toast.success("PDF attendance certificate downloaded!");
    } catch (err) {
      if (err?.response?.data instanceof Blob) {
        try {
          const text = await err.response.data.text();
          const parsed = JSON.parse(text);
          toast.error(parsed?.error || errMsg(err));
        } catch {
          toast.error(errMsg(err));
        }
      } else {
        toast.error(errMsg(err));
      }
    } finally {
      setDownloadingId(null);
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow="Passes"
        title="My Tickets & Certificates"
        subtitle="View your QR door passes, check waitlist positions, and download attendance certificates."
      />

      {loading ? (
        <LoadingGrid count={4} />
      ) : tickets.length === 0 ? (
        <EmptyState
          icon={Ticket}
          title="No registered events yet"
          message="Browse open campus events to claim a confirmed seat or join a waitlist."
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {tickets.map((t) => {
            const isConfirmed = t.status === "CONFIRMED";
            const isWaitlisted = t.status === "WAITLISTED";
            const isCheckedIn = t.status === "CHECKED_IN";
            const isCancelled = t.status === "CANCELLED";
            const event = t.eventId || {};

            return (
              <div
                key={t._id}
                className="glass glass-hover flex h-full flex-col justify-between p-5"
              >
                <div>
                  <div className="mb-3 flex items-start justify-between gap-2">
                    <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-amber-300">
                      {event.clubName || "Campus Club"}
                    </span>
                    <StatusBadge status={t.status} />
                  </div>

                  <h3 className="text-lg font-semibold leading-snug text-zinc-100">
                    {event.title}
                  </h3>

                  <div className="mt-4 space-y-2 text-xs text-zinc-300">
                    <div className="flex items-center gap-2">
                      <Building2 className="h-3.5 w-3.5 shrink-0 text-zinc-500" />
                      <span>{event.venueId?.name || "Campus Facility"}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Clock className="h-3.5 w-3.5 shrink-0 text-zinc-500" />
                      <span>{fmtRange(event.startTime, event.endTime)}</span>
                    </div>
                  </div>

                  {/* QR Pass Preview for Confirmed */}
                  {isConfirmed && t.qrToken && (
                    <div className="mt-5 flex items-center justify-between rounded-xl border border-zinc-800 bg-carbon-950/80 p-3.5">
                      <div className="flex items-center gap-3">
                        <div className="rounded-lg bg-white p-1.5">
                          <QRCodeSVG value={t.qrToken} size={52} />
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-zinc-100">Door Entry Pass</p>
                          <p className="mt-0.5 font-mono text-[10.5px] text-zinc-500">
                            {t.qrToken.slice(0, 10)}...
                          </p>
                        </div>
                      </div>
                      <button
                        onClick={() => setSelectedTicket(t)}
                        className="btn btn-ghost btn-sm"
                        title="Enlarge Pass"
                      >
                        <Maximize2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}

                  {/* Waitlist Banner */}
                  {isWaitlisted && (
                    <div className="mt-5 rounded-xl border border-zinc-800 bg-carbon-950/80 p-3.5 text-xs">
                      <div className="mb-1 flex items-center gap-1.5 font-semibold text-zinc-100">
                        <Hourglass className="h-3.5 w-3.5 text-amber-400" />
                        <span>FIFO Waitlist · Position #{t.waitlistPosition ?? 1}</span>
                      </div>
                      <p className="leading-relaxed text-zinc-400">
                        You&rsquo;ll be promoted automatically if a confirmed seat opens.
                      </p>
                    </div>
                  )}

                  {/* Checked In Banner */}
                  {isCheckedIn && (
                    <div className="mt-5 rounded-xl border border-zinc-800 bg-carbon-950/80 p-3.5 text-xs">
                      <div className="flex items-center gap-1.5 font-semibold text-zinc-100">
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                        <span>Attendance Verified</span>
                      </div>
                      <p className="mt-1 font-mono text-[11px] text-zinc-400">
                        Checked in {fmtDateTime(t.checkedInAt)}
                      </p>
                    </div>
                  )}
                </div>

                <div className="mt-6 flex items-center justify-between gap-2 border-t border-zinc-800/80 pt-4">
                  {isCheckedIn && (
                    <button
                      onClick={() => handleDownloadCert(t)}
                      disabled={downloadingId === t._id}
                      className="btn btn-primary btn-sm w-full"
                    >
                      {downloadingId === t._id ? <Spinner /> : <Download className="h-3.5 w-3.5" />}
                      Download Certificate
                    </button>
                  )}

                  {(isConfirmed || isWaitlisted) &&
                    (!event.status || event.status === "APPROVED_OPEN") && (
                    <ConfirmButton
                      onConfirm={() => handleCancel(t._id)}
                      disabled={cancellingId === t._id}
                      confirmLabel="Click again to cancel seat"
                      className="btn btn-danger btn-sm w-full"
                    >
                      {isConfirmed ? "Cancel Ticket" : "Leave Waitlist"}
                    </ConfirmButton>
                  )}

                  {isCancelled && (
                    <span className="text-xs italic text-zinc-500">Registration cancelled</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Enlarged QR Modal */}
      <Modal
        open={Boolean(selectedTicket)}
        onClose={() => setSelectedTicket(null)}
        title="Official Event Door Pass"
        footer={
          <button onClick={() => setSelectedTicket(null)} className="btn btn-ghost btn-sm">
            Close
          </button>
        }
      >
        {selectedTicket && (
          <div className="flex flex-col items-center justify-center p-4 text-center">
            <div className="mb-4 rounded-2xl bg-white p-4 shadow-card">
              <QRCodeSVG value={selectedTicket.qrToken || ""} size={210} />
            </div>
            <h3 className="text-lg font-bold text-zinc-100">
              {selectedTicket.eventId?.title || "Event Pass"}
            </h3>
            <p className="mt-1 text-xs text-zinc-400">
              Attendee: <span className="font-medium text-zinc-100">{user.name}</span> (
              {user.department})
            </p>
            <div className="mt-4 w-full space-y-1 rounded-xl border border-zinc-800 bg-carbon-950 p-3 text-xs text-zinc-300">
              <p>
                <span className="text-zinc-500">Venue:</span>{" "}
                {selectedTicket.eventId?.venueId?.name || "Campus Venue"}
              </p>
              <p>
                <span className="text-zinc-500">Token ID:</span>{" "}
                <span className="font-mono text-amber-300">{selectedTicket.qrToken}</span>
              </p>
            </div>
            <p className="mt-4 text-[11px] text-amber-300/90">
              Present this QR code at the entrance. Single-use scan prevents duplicate reuse.
            </p>
          </div>
        )}
      </Modal>
    </div>
  );
}
