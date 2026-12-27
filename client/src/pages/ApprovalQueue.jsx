import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  ShieldCheck,
  BadgeCheck,
  CheckCircle2,
  XCircle,
  Trash2,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import api, { errMsg } from "../api/client";
import {
  PageHeader,
  StatusBadge,
  StatusPipeline,
  EmptyState,
  LoadingGrid,
  Modal,
  Spinner,
  ConfirmButton,
} from "../components/ui";
import { fmtDateTime, fmtRange, fmtEquipmentList } from "../utils/format";

export default function ApprovalQueue() {
  const { user } = useAuth();
  const toast = useToast();
  const isIncharge = user.role === "incharge";
  const isDean = user.role === "osa_dean";
  const isAdmin = user.role === "admin";

  const [searchParams] = useSearchParams();
  const tabParam = searchParams.get("tab");
  const validTabs = ["pending", "active_holds", "history"];
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState(
    validTabs.includes(tabParam) ? tabParam : "pending"
  );

  useEffect(() => {
    if (validTabs.includes(tabParam)) {
      setActiveTab(tabParam);
    }
  }, [tabParam]);

  const [selectedBooking, setSelectedBooking] = useState(null);
  const [actionType, setActionType] = useState(null);
  const [remarks, setRemarks] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function loadBookings() {
    try {
      setLoading(true);
      const res = await api.get("/bookings");
      setBookings(res.data.bookings || []);
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadBookings();
  }, []);

  async function handleDeleteBooking(id) {
    try {
      await api.delete(`/bookings/${id}`);
      toast.success("Event and all associated records permanently deleted.");
      await loadBookings();
    } catch (err) {
      toast.error(errMsg(err));
    }
  }

  function handleOpenAction(booking, type) {
    setSelectedBooking(booking);
    setActionType(type);
    setRemarks(
      type === "approve"
        ? booking.status === "PENDING_INCHARGE"
          ? "Venue verified and available. Approved for Dean review."
          : "Final venue lock approved by Dean. Event open for student registration."
        : ""
    );
  }

  async function handleConfirmAction(e) {
    e.preventDefault();
    if (!selectedBooking || !actionType) return;
    setSubmitting(true);
    try {
      if (actionType === "approve") {
        if (selectedBooking.status === "PENDING_INCHARGE") {
          await api.patch(`/bookings/${selectedBooking._id}/incharge-approve`, {
            remarks,
          });
          toast.success("Stage 1 In-Charge Approval recorded! Forwarded to Dean.");
        } else if (selectedBooking.status === "PENDING_OSA_DEAN") {
          await api.patch(`/bookings/${selectedBooking._id}/dean-approve`, {
            remarks,
          });
          toast.success("Stage 2 Dean Approval recorded! Venue locked & open for students.");
        }
      } else {
        const res = await api.patch(`/bookings/${selectedBooking._id}/cancel-or-reject`, {
          reason: remarks || "Booking rejected by administration",
        });
        toast.info(res.data.message || "Booking rejected. Venue and equipment holds released.");
      }
      setSelectedBooking(null);
      await loadBookings();
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setSubmitting(false);
    }
  }

  const sortedBookings = [...bookings].sort(
    (a, b) => new Date(b.createdAt || b.startTime) - new Date(a.createdAt || a.startTime)
  );

  const isPendingForMe = (b) => {
    if (isIncharge) {
      return (
        b.status === "PENDING_INCHARGE" &&
        (isAdmin || b.venueId?.inchargeId === user._id || b.venueId?.inchargeId?._id === user._id)
      );
    }
    if (isDean) return b.status === "PENDING_OSA_DEAN";
    return ["PENDING_INCHARGE", "PENDING_OSA_DEAN"].includes(b.status);
  };

  const pendingCount = sortedBookings.filter(isPendingForMe).length;
  const activeHoldsCount = sortedBookings.filter((b) =>
    ["PENDING_INCHARGE", "PENDING_OSA_DEAN", "APPROVED_OPEN"].includes(b.status)
  ).length;
  const historyCount = sortedBookings.filter((b) =>
    ["COMPLETED", "REJECTED", "CANCELLED"].includes(b.status)
  ).length;

  const filteredBookings = sortedBookings.filter((b) => {
    if (activeTab === "pending") return isPendingForMe(b);
    if (activeTab === "active_holds") {
      return ["PENDING_INCHARGE", "PENDING_OSA_DEAN", "APPROVED_OPEN"].includes(b.status);
    }
    return ["COMPLETED", "REJECTED", "CANCELLED"].includes(b.status);
  });

  return (
    <div>
      <PageHeader
        eyebrow="Approvals"
        title="Venue Approval Queue"
        subtitle="Review and sanction event requests for assigned campus venues and equipment."
      />

      {/* Tab Filter */}
      <div className="mb-6 inline-flex flex-wrap items-center gap-1 rounded-xl border border-zinc-800 bg-carbon-900 p-1 shadow-card">
        {[
          { key: "pending", label: `Pending My Action (${pendingCount})` },
          { key: "active_holds", label: `All Active Holds (${activeHoldsCount})` },
          { key: "history", label: `Past / History (${historyCount})` },
        ].map((t) => (
          <button
            key={t.key}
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

      {loading ? (
        <LoadingGrid count={4} />
      ) : filteredBookings.length === 0 ? (
        <EmptyState
          icon={ShieldCheck}
          title="Approval queue is clear"
          message={
            activeTab === "pending"
              ? "There are no pending booking requests requiring your approval right now."
              : "No records found in this category."
          }
        />
      ) : (
        <div className="space-y-5">
          {filteredBookings.map((b) => {
            const isAssignedIncharge =
              b.venueId?.inchargeId === user._id ||
              b.venueId?.inchargeId?._id === user._id;
            const canInchargeApprove =
              b.status === "PENDING_INCHARGE" &&
              (isAdmin || (isIncharge && isAssignedIncharge));
            const canDeanApprove =
              b.status === "PENDING_OSA_DEAN" && (isAdmin || isDean);

            return (
              <div key={b._id} className="glass glass-hover p-6">
                <div className="mb-4 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                  <div>
                    <div className="mb-1 flex flex-wrap items-center gap-2">
                      <h3 className="text-lg font-bold text-zinc-100">{b.title}</h3>
                      <StatusBadge status={b.status} />
                    </div>
                    <p className="text-xs text-zinc-400">
                      Organized by{" "}
                      <span className="font-medium text-amber-300">{b.clubName}</span> (
                      {b.organizerId?.name || "Organizer"}) · Venue:{" "}
                      <span className="font-medium text-zinc-200">
                        {b.venueId?.name || "Campus Venue"}
                      </span>{" "}
                      ({b.venueId?.building || "Main Block"})
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {canInchargeApprove && (
                      <button
                        onClick={() => handleOpenAction(b, "approve")}
                        className="btn btn-primary btn-sm"
                      >
                        <ShieldCheck className="h-3.5 w-3.5" /> Approve Stage 1
                      </button>
                    )}

                    {canDeanApprove && (
                      <button
                        onClick={() => handleOpenAction(b, "approve")}
                        className="btn btn-primary btn-sm"
                      >
                        <BadgeCheck className="h-3.5 w-3.5" /> Final Approve &amp; Lock
                      </button>
                    )}

                    {(canInchargeApprove || canDeanApprove) && (
                      <button
                        onClick={() => handleOpenAction(b, "reject")}
                        className="btn btn-danger btn-sm"
                      >
                        <XCircle className="h-3.5 w-3.5" /> Reject
                      </button>
                    )}

                    {isAdmin && (
                      <ConfirmButton
                        onConfirm={() => handleDeleteBooking(b._id)}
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
                    <span className="mb-1 block text-zinc-500">Reserved Window</span>
                    <span className="font-semibold text-zinc-100">
                      {fmtRange(b.startTime, b.endTime)}
                    </span>
                    <p className="mt-0.5 text-[11px] text-zinc-400">
                      Turnaround gap until {fmtDateTime(b.bufferEndTime)}
                    </p>
                  </div>

                  <div className="bg-carbon-950/60 p-3.5">
                    <span className="mb-1 block text-zinc-500">Requested Capacity</span>
                    <span className="font-semibold text-zinc-100">
                      {b.requestedSeats} Seats{" "}
                      <span className="font-normal text-zinc-400">
                        (Max: {b.venueId?.capacity || "—"})
                      </span>
                    </span>
                  </div>

                  <div className="bg-carbon-950/60 p-3.5">
                    <span className="mb-1 block text-zinc-500">Requested Equipment</span>
                    <span className="text-zinc-200">{fmtEquipmentList(b, "None")}</span>
                  </div>
                </div>

                {b.description && (
                  <p className="mt-3 text-xs italic text-zinc-400">&ldquo;{b.description}&rdquo;</p>
                )}

                {b.inchargeApproval?.approvedAt && (
                  <div className="mt-3 flex items-center gap-2 text-xs text-zinc-400">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                    <span>
                      <span className="font-medium text-zinc-200">Stage 1 passed:</span> Approved by{" "}
                      {b.inchargeApproval.approvedBy?.name || "In-Charge"} at{" "}
                      {fmtDateTime(b.inchargeApproval.approvedAt)}
                      {b.inchargeApproval.remarks && ` ("${b.inchargeApproval.remarks}")`}
                    </span>
                  </div>
                )}

                {b.rejectionReason && ["REJECTED", "CANCELLED"].includes(b.status) && (
                  <div className="mt-3 flex items-center gap-2 text-xs text-zinc-400">
                    <XCircle className="h-3.5 w-3.5 shrink-0 text-rose-400" />
                    <span>
                      <span className="font-medium text-zinc-200">
                        {b.status === "REJECTED" ? "Rejection reason:" : "Cancellation reason:"}
                      </span>{" "}
                      {b.rejectionReason}
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Approval / Rejection Modal */}
      <Modal
        open={Boolean(selectedBooking)}
        onClose={() => setSelectedBooking(null)}
        title={
          actionType === "approve"
            ? selectedBooking?.status === "PENDING_INCHARGE"
              ? "Stage 1: Venue In-Charge Approval"
              : "Stage 2: Dean Final Venue Lock"
            : "Reject Booking Request"
        }
        footer={
          <>
            <button
              type="button"
              onClick={() => setSelectedBooking(null)}
              className="btn btn-ghost btn-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="approval-form"
              disabled={submitting}
              className={`btn btn-sm ${actionType === "approve" ? "btn-primary" : "btn-danger"}`}
            >
              {submitting ? <Spinner /> : null}
              {actionType === "approve" ? "Confirm Approval" : "Confirm Rejection"}
            </button>
          </>
        }
      >
        {selectedBooking && (
          <form id="approval-form" onSubmit={handleConfirmAction} className="space-y-4 text-sm">
            <div className="space-y-1.5 rounded-xl border border-zinc-800 bg-carbon-950 p-4 text-xs text-zinc-300">
              <p>
                <span className="text-zinc-500">Event:</span>{" "}
                <span className="font-semibold text-zinc-100">{selectedBooking.title}</span>
              </p>
              <p>
                <span className="text-zinc-500">Club:</span> {selectedBooking.clubName}
              </p>
              <p>
                <span className="text-zinc-500">Venue:</span> {selectedBooking.venueId?.name} (
                {selectedBooking.requestedSeats} seats)
              </p>
              <p>
                <span className="text-zinc-500">Time:</span>{" "}
                {fmtRange(selectedBooking.startTime, selectedBooking.endTime)}
              </p>
              <p>
                <span className="text-zinc-500">Equipment:</span>{" "}
                {fmtEquipmentList(selectedBooking, "None")}
              </p>
            </div>

            <div>
              <label className="label">
                {actionType === "approve" ? "Approval Remarks" : "Reason for Rejection"}
              </label>
              <textarea
                rows={3}
                required={actionType === "reject"}
                className="input resize-none text-xs"
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                placeholder={
                  actionType === "approve"
                    ? "Add any room setup notes or remarks..."
                    : "Specify the reason (e.g. exam conflict, maintenance)..."
                }
              />
            </div>

            {actionType === "approve" && selectedBooking.status === "PENDING_OSA_DEAN" && (
              <p className="text-xs text-emerald-400">
                Approving will lock the venue slot and open registrations for students campus-wide.
              </p>
            )}

            {actionType === "reject" && (
              <p className="text-xs text-rose-300">
                Rejecting immediately releases all venue and equipment holds for other clubs.
              </p>
            )}
          </form>
        )}
      </Modal>
    </div>
  );
}
