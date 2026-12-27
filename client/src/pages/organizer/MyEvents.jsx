import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  CalendarCheck,
  CalendarPlus,
  ScanLine,
  CheckCircle2,
  XCircle,
  Trash2,
  RotateCcw,
  Users,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import api, { errMsg } from "../../api/client";
import {
  PageHeader,
  StatusBadge,
  StatusPipeline,
  SeatBar,
  EmptyState,
  LoadingGrid,
  ConfirmButton,
} from "../../components/ui";
import {
  fmtDateTime,
  fmtRange,
  fmtEquipmentList,
  getBookingEquipment,
  idOf,
} from "../../utils/format";

export default function MyEvents() {
  const { user } = useAuth();
  const toast = useToast();

  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("all");
  const [actionBusyId, setActionBusyId] = useState(null);

  async function loadMyEvents() {
    try {
      setLoading(true);
      const res = await api.get("/bookings?scope=mine");
      setBookings(res.data.bookings || []);
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadMyEvents();
  }, []);

  async function handleCancelBooking(id) {
    setActionBusyId(id);
    try {
      const res = await api.patch(`/bookings/${id}/cancel-or-reject`, {
        reason: "Organizer voluntarily cancelled the venue reservation",
      });
      toast.info(res.data.message || "Booking cancelled. Venue and equipment holds released.");
      await loadMyEvents();
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setActionBusyId(null);
    }
  }

  async function handleCompleteEvent(id) {
    setActionBusyId(id);
    try {
      const res = await api.patch(`/bookings/${id}/complete`);
      toast.success(
        `Event closed! Marked ${res.data.noShowCount || 0} unscanned confirmed tickets as No-Show.`
      );
      await loadMyEvents();
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setActionBusyId(null);
    }
  }

  async function handleDeleteBooking(id) {
    setActionBusyId(id);
    try {
      await api.delete(`/bookings/${id}`);
      toast.success("Event and all associated records permanently deleted.");
      await loadMyEvents();
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setActionBusyId(null);
    }
  }

  const sortedBookings = [...bookings].sort(
    (a, b) => new Date(b.createdAt || b.startTime) - new Date(a.createdAt || a.startTime)
  );
  const isActiveStatus = (status) =>
    ["PENDING_INCHARGE", "PENDING_OSA_DEAN", "APPROVED_OPEN"].includes(status);
  const activeCount = sortedBookings.filter((b) => isActiveStatus(b.status)).length;
  const pastCount = sortedBookings.length - activeCount;
  const filteredBookings = sortedBookings.filter((b) => {
    if (activeTab === "active") return isActiveStatus(b.status);
    if (activeTab === "past") return !isActiveStatus(b.status);
    return true;
  });

  return (
    <div>
      <PageHeader
        eyebrow="Club Events"
        title="My Club Events"
        subtitle="Manage your scheduled club events, door check-ins, and attendee rosters."
        actions={
          <Link to="/book" className="btn btn-primary">
            <CalendarPlus className="h-4 w-4" /> Book New Venue
          </Link>
        }
      />

      {!loading && bookings.length > 0 && (
        <div className="mb-6 inline-flex flex-wrap items-center gap-1 rounded-xl border border-zinc-800 bg-carbon-900 p-1 shadow-card">
          {[
            { key: "all", label: `All (${sortedBookings.length})` },
            { key: "active", label: `Active (${activeCount})` },
            { key: "past", label: `Past / Closed (${pastCount})` },
          ].map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setActiveTab(t.key)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-medium transition ${
                activeTab === t.key
                  ? "bg-zinc-100 font-semibold text-zinc-950"
                  : "text-zinc-400 hover:bg-carbon-800 hover:text-zinc-100"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      )}

      {loading ? (
        <LoadingGrid count={4} />
      ) : bookings.length === 0 ? (
        <EmptyState
          icon={CalendarCheck}
          title="No event requests submitted yet"
          message="Your club hasn't placed any venue bookings. Submit a request to hold a venue slot."
          action={
            <Link to="/book" className="btn btn-primary btn-sm">
              Book a Venue
            </Link>
          }
        />
      ) : filteredBookings.length === 0 ? (
        <EmptyState
          icon={CalendarCheck}
          title={activeTab === "active" ? "No active events" : "No past or closed events"}
          message={
            activeTab === "active"
              ? "You have no pending or open venue holds right now."
              : "Completed, rejected, and cancelled events will appear here."
          }
        />
      ) : (
        <div className="space-y-5">
          {filteredBookings.map((b) => {
            const isHoldActive = ["PENDING_INCHARGE", "PENDING_OSA_DEAN", "APPROVED_OPEN"].includes(
              b.status
            );
            const isOpen = b.status === "APPROVED_OPEN";
            const isCompleted = b.status === "COMPLETED";
            const canRebook = ["REJECTED", "CANCELLED"].includes(b.status);
            const isBusy = actionBusyId === b._id;

            return (
              <div key={b._id} className="glass glass-hover p-6">
                <div className="mb-4 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                  <div>
                    <div className="mb-1 flex flex-wrap items-center gap-2">
                      <h3 className="text-lg font-bold text-zinc-100">{b.title}</h3>
                      <StatusBadge status={b.status} />
                    </div>
                    <p className="text-xs text-zinc-400">
                      Host: <span className="font-medium text-amber-300">{b.clubName}</span> ·{" "}
                      {b.venueId?.name || "Campus Venue"} ({b.venueId?.building || "Main"})
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {isOpen && (
                      <Link
                        to={`/my-events/${b._id}/scanner`}
                        className="btn btn-primary btn-sm"
                      >
                        <ScanLine className="h-3.5 w-3.5" /> Door Scanner
                      </Link>
                    )}

                    {isCompleted && (
                      <Link
                        to={`/my-events/${b._id}/scanner`}
                        className="btn btn-ghost btn-sm"
                      >
                        <Users className="h-3.5 w-3.5" /> Attendance Roster
                      </Link>
                    )}

                    {isOpen && (
                      <ConfirmButton
                        onConfirm={() => handleCompleteEvent(b._id)}
                        disabled={isBusy}
                        confirmLabel="Confirm Close & Flag No-Shows"
                        className="btn btn-ghost btn-sm"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" /> Close Event
                      </ConfirmButton>
                    )}

                    {canRebook && (
                      <Link
                        to="/book"
                        state={{
                          rebook: {
                            title: b.title,
                            clubName: b.clubName,
                            description: b.description || "",
                            requestedSeats: b.requestedSeats,
                            venueId: idOf(b.venueId),
                            venueName: b.venueId?.name || "",
                            startTime: b.startTime,
                            endTime: b.endTime,
                            bufferMinutes: b.bufferMinutes ?? 15,
                            equipment: getBookingEquipment(b),
                            rejectionReason: b.rejectionReason || "",
                            previousStatus: b.status,
                          },
                        }}
                        className="btn btn-primary btn-sm"
                      >
                        <RotateCcw className="h-3.5 w-3.5" /> Pick Another Slot
                      </Link>
                    )}

                    {isHoldActive && (
                      <ConfirmButton
                        onConfirm={() => handleCancelBooking(b._id)}
                        disabled={isBusy}
                        confirmLabel="Click to Release Venue Hold"
                        className="btn btn-danger btn-sm"
                      >
                        <XCircle className="h-3.5 w-3.5" /> Cancel Booking
                      </ConfirmButton>
                    )}

                    {user.role === "admin" && (
                      <ConfirmButton
                        onConfirm={() => handleDeleteBooking(b._id)}
                        disabled={isBusy}
                        confirmLabel="Delete Permanently"
                        className="btn btn-ghost btn-sm text-rose-400 hover:bg-rose-500/10 hover:text-rose-300"
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Delete
                      </ConfirmButton>
                    )}
                  </div>
                </div>

                {/* Pipeline visualizer */}
                <div className="my-4 rounded-xl border border-zinc-800/80 bg-carbon-950/70 p-4">
                  <StatusPipeline booking={b} />
                </div>

                {/* Symmetric Details Bar */}
                <div className="sym-grid text-xs sm:grid-cols-3">
                  <div className="bg-carbon-950/60 p-3.5">
                    <span className="mb-1 block text-zinc-500">Scheduled Window</span>
                    <span className="font-semibold text-zinc-100">
                      {fmtRange(b.startTime, b.endTime)}
                    </span>
                    <p className="mt-0.5 text-[11px] text-zinc-400">
                      Turnaround gap until {fmtDateTime(b.bufferEndTime)}
                    </p>
                  </div>

                  <div className="bg-carbon-950/60 p-3.5">
                    <span className="mb-1 block text-zinc-500">Equipment</span>
                    <span className="text-zinc-200">
                      {fmtEquipmentList(b, "No extra equipment")}
                    </span>
                  </div>

                  <div className="bg-carbon-950/60 p-3.5">
                    <span className="mb-1.5 block text-zinc-500">Seat Registration Cap</span>
                    <SeatBar
                      confirmed={b.confirmedCount || 0}
                      total={b.requestedSeats}
                      waitlisted={b.registrationStats?.WAITLISTED || 0}
                    />
                  </div>
                </div>

                {/* Approval Remarks Banner */}
                {(b.inchargeApproval?.remarks || b.deanApproval?.remarks || b.rejectionReason) && (
                  <div className="mt-4 space-y-1 rounded-xl border border-zinc-800 bg-carbon-950/70 p-3 text-xs">
                    {b.inchargeApproval?.remarks && (
                      <p className="text-zinc-300">
                        <span className="font-semibold text-sky-300">In-Charge Note:</span>{" "}
                        {b.inchargeApproval.remarks}
                      </p>
                    )}
                    {b.deanApproval?.remarks && (
                      <p className="text-zinc-300">
                        <span className="font-semibold text-indigo-300">Dean Note:</span>{" "}
                        {b.deanApproval.remarks}
                      </p>
                    )}
                    {b.rejectionReason && (
                      <p className="font-medium text-rose-300">Reason: {b.rejectionReason}</p>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
