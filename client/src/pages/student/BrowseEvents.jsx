import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  CalendarCheck,
  Building2,
  Clock,
  Ticket,
  CheckCircle2,
  Hourglass,
  ArrowRight,
  User,
  ShieldCheck,
  Info,
  Search,
  X,
} from "lucide-react";
import { useToast } from "../../context/ToastContext";
import api, { errMsg } from "../../api/client";
import {
  PageHeader,
  StatusBadge,
  SeatBar,
  EmptyState,
  LoadingGrid,
  Modal,
  Spinner,
} from "../../components/ui";
import { fmtRange } from "../../utils/format";

export default function BrowseEvents() {
  const toast = useToast();

  const [events, setEvents] = useState([]);
  const [myTickets, setMyTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterMode, setFilterMode] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [registeringId, setRegisteringId] = useState(null);

  async function loadData() {
    try {
      setLoading(true);
      const [eventsRes, ticketsRes] = await Promise.all([
        api.get("/bookings?status=APPROVED_OPEN"),
        api.get("/registrations/me"),
      ]);
      setEvents(eventsRes.data.bookings || []);
      setMyTickets(ticketsRes.data.registrations || []);
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  async function handleRegister(event) {
    setRegisteringId(event._id);
    try {
      const res = await api.post(`/events/${event._id}/register`);
      const { seatStatus } = res.data;
      if (seatStatus === "CONFIRMED") {
        toast.success(`Seat confirmed for "${event.title}"! QR ticket issued.`);
      } else {
        toast.warn("Event is at capacity. You have been added to the FIFO waitlist.");
      }
      setSelectedEvent(null);
      await loadData();
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setRegisteringId(null);
    }
  }

  const registeredEventMap = new Map();
  myTickets.forEach((t) => {
    if (t.eventId && t.status !== "CANCELLED") {
      registeredEventMap.set(t.eventId._id, t);
    }
  });

  const activeTicketsCount = myTickets.filter((t) =>
    ["CONFIRMED", "WAITLISTED", "CHECKED_IN"].includes(t.status)
  ).length;
  const openSeatsCount = events.filter(
    (e) => (e.confirmedCount || 0) < e.requestedSeats
  ).length;
  const registeredCount = events.filter((e) => registeredEventMap.has(e._id)).length;

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredEvents = events.filter((e) => {
    const isFull = (e.confirmedCount || 0) >= e.requestedSeats;
    const isRegistered = registeredEventMap.has(e._id);
    const matchesFilter =
      filterMode === "all" ||
      (filterMode === "open" && !isFull) ||
      (filterMode === "registered" && isRegistered);
    if (!matchesFilter) return false;
    if (!normalizedQuery) return true;
    const haystack = [
      e.title,
      e.clubName,
      e.venueId?.name,
      e.venueId?.building,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    return haystack.includes(normalizedQuery);
  });

  const selectedReg = selectedEvent ? registeredEventMap.get(selectedEvent._id) : null;
  const selectedIsFull = selectedEvent
    ? (selectedEvent.confirmedCount || 0) >= selectedEvent.requestedSeats
    : false;
  const selectedIsBusy = selectedEvent ? registeringId === selectedEvent._id : false;

  return (
    <div>
      <PageHeader
        eyebrow="Events"
        title="Open Campus Events"
        subtitle="Discover and register for upcoming workshops, hackathons, and club sessions."
        actions={
          <Link to="/tickets" className="btn btn-ghost btn-sm">
            <Ticket className="h-4 w-4 text-emerald-400" /> My Tickets ({activeTicketsCount})
          </Link>
        }
      />

      {!loading && events.length > 0 && (
        <div className="mb-6 flex flex-col items-center justify-between gap-3 sm:flex-row">
          <div className="inline-flex w-full items-center gap-1 rounded-xl border border-zinc-800 bg-carbon-900 p-1 shadow-card sm:w-auto">
            {[
              { key: "all", label: `All (${events.length})` },
              { key: "open", label: `Seats Open (${openSeatsCount})` },
              { key: "registered", label: `Registered (${registeredCount})` },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setFilterMode(tab.key)}
                className={`flex-1 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium transition sm:flex-none ${
                  filterMode === tab.key
                    ? "bg-zinc-100 font-semibold text-zinc-950"
                    : "text-zinc-400 hover:bg-carbon-800 hover:text-zinc-100"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
            <input
              type="text"
              placeholder="Search event, club, or venue..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="input py-2 pl-9 pr-8 text-xs"
              aria-label="Search open campus events"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-zinc-500 transition hover:text-zinc-200"
                aria-label="Clear event search"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      )}

      {loading ? (
        <LoadingGrid count={6} />
      ) : events.length === 0 ? (
        <EmptyState
          icon={CalendarCheck}
          title="No open events available"
          message="Once venue bookings pass In-Charge and Dean approval, they appear here for student registration."
        />
      ) : filteredEvents.length === 0 ? (
        <EmptyState
          icon={Search}
          title="No matching events"
          message="Try clearing your search or switching filters."
          action={
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setFilterMode("all");
              }}
              className="btn btn-ghost btn-sm"
            >
              Clear filters
            </button>
          }
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filteredEvents.map((e) => {
            const existingReg = registeredEventMap.get(e._id);
            const isFull = (e.confirmedCount || 0) >= e.requestedSeats;

            return (
              <div
                key={e._id}
                className="glass glass-hover flex h-full flex-col justify-between p-5"
              >
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => setSelectedEvent(e)}
                  onKeyDown={(ev) => {
                    if (ev.key === "Enter" || ev.key === " ") {
                      ev.preventDefault();
                      setSelectedEvent(e);
                    }
                  }}
                  className="cursor-pointer rounded-lg text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/50"
                >
                  <div className="mb-3 flex items-start justify-between gap-2">
                    <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-amber-300">
                      {e.clubName}
                    </span>
                    <StatusBadge status={e.status} />
                  </div>

                  <h3 className="text-lg font-semibold leading-snug text-zinc-100">{e.title}</h3>
                  {e.description && (
                    <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-zinc-400">
                      {e.description}
                    </p>
                  )}

                  <div className="mt-4 space-y-2 text-xs text-zinc-300">
                    <div className="flex items-center gap-2">
                      <Building2 className="h-3.5 w-3.5 shrink-0 text-zinc-500" />
                      <span>
                        {e.venueId?.name || "Campus Venue"} ({e.venueId?.building || "Main"})
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Clock className="h-3.5 w-3.5 shrink-0 text-zinc-500" />
                      <span>{fmtRange(e.startTime, e.endTime)}</span>
                    </div>
                  </div>
                </div>

                <div className="mt-6 space-y-4 border-t border-zinc-800/80 pt-4">
                  <SeatBar
                    confirmed={e.confirmedCount || 0}
                    total={e.requestedSeats}
                    waitlisted={e.registrationStats?.WAITLISTED || 0}
                  />

                  {existingReg ? (
                    <div className="flex items-center justify-between rounded-lg border border-zinc-800 bg-carbon-950/70 px-3 py-2.5">
                      <div className="flex items-center gap-2 text-xs">
                        {existingReg.status === "CONFIRMED" || existingReg.status === "CHECKED_IN" ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                        ) : (
                          <Hourglass className="h-4 w-4 text-amber-400" />
                        )}
                        <span className="font-medium text-zinc-100">
                          {existingReg.status === "CHECKED_IN"
                            ? "Attended"
                            : existingReg.status === "CONFIRMED"
                            ? "Confirmed Ticket"
                            : "Waitlisted"}
                        </span>
                      </div>
                      <Link
                        to="/tickets"
                        className="flex items-center gap-1 text-xs font-medium text-amber-400 hover:text-amber-300"
                      >
                        View <ArrowRight className="h-3 w-3" />
                      </Link>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setSelectedEvent(e)}
                      className={`btn w-full ${isFull ? "btn-ghost" : "btn-primary"}`}
                    >
                      {isFull ? (
                        <>
                          <Hourglass className="h-4 w-4 text-amber-400" /> View Details &amp;
                          Waitlist
                        </>
                      ) : (
                        <>
                          <Ticket className="h-4 w-4" /> View Details &amp; Register
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Event Details & Registration Confirmation Modal */}
      <Modal
        open={Boolean(selectedEvent)}
        onClose={() => {
          if (!selectedIsBusy) setSelectedEvent(null);
        }}
        title="Event Details"
        footer={
          selectedEvent &&
          (selectedReg ? (
            <>
              <button
                type="button"
                onClick={() => setSelectedEvent(null)}
                className="btn btn-ghost btn-sm"
              >
                Close
              </button>
              <Link
                to="/tickets"
                onClick={() => setSelectedEvent(null)}
                className="btn btn-primary btn-sm"
              >
                View My Tickets <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </>
          ) : (
            <>
              <button
                type="button"
                disabled={selectedIsBusy}
                onClick={() => setSelectedEvent(null)}
                className="btn btn-ghost btn-sm"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={selectedIsBusy}
                onClick={() => handleRegister(selectedEvent)}
                className={`btn btn-sm ${
                  selectedIsFull
                    ? "btn-ghost border-amber-500/40 text-amber-300 hover:border-amber-400/60"
                    : "btn-primary"
                }`}
              >
                {selectedIsBusy ? (
                  <Spinner />
                ) : selectedIsFull ? (
                  <>
                    <Hourglass className="h-3.5 w-3.5 text-amber-400" /> Confirm &amp; Join Waitlist
                  </>
                ) : (
                  <>
                    <Ticket className="h-3.5 w-3.5" /> Confirm Registration
                  </>
                )}
              </button>
            </>
          ))
        }
      >
        {selectedEvent && (
          <div className="space-y-5">
            <div>
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-amber-300">
                  {selectedEvent.clubName}
                </span>
                <StatusBadge status={selectedEvent.status} />
              </div>
              <h3 className="text-xl font-bold tracking-tight text-zinc-100">
                {selectedEvent.title}
              </h3>
            </div>

            <div className="surface-inset p-4">
              <p className="mb-1.5 font-mono text-[10.5px] font-medium uppercase tracking-wider text-zinc-500">
                About this event
              </p>
              {selectedEvent.description?.trim() ? (
                <p className="whitespace-pre-line text-sm leading-relaxed text-zinc-300">
                  {selectedEvent.description}
                </p>
              ) : (
                <p className="text-sm italic text-zinc-500">
                  No additional description provided by the organizer.
                </p>
              )}
            </div>

            <div className="sym-grid sm:grid-cols-2">
              <div className="bg-carbon-950/80 p-3.5">
                <div className="mb-1 flex items-center gap-1.5 text-[11px] text-zinc-500">
                  <Building2 className="h-3.5 w-3.5" />
                  <span>Venue</span>
                </div>
                <p className="text-sm font-medium text-zinc-100">
                  {selectedEvent.venueId?.name || "Campus Venue"}
                </p>
                <p className="text-xs text-zinc-400">
                  {selectedEvent.venueId?.building || "Main Campus"}
                </p>
              </div>

              <div className="bg-carbon-950/80 p-3.5">
                <div className="mb-1 flex items-center gap-1.5 text-[11px] text-zinc-500">
                  <Clock className="h-3.5 w-3.5" />
                  <span>Schedule</span>
                </div>
                <p className="text-sm font-medium text-zinc-100">
                  {fmtRange(selectedEvent.startTime, selectedEvent.endTime)}
                </p>
                <p className="text-xs text-zinc-400">Doors open on time · QR pass required</p>
              </div>

              <div className="bg-carbon-950/80 p-3.5">
                <div className="mb-1 flex items-center gap-1.5 text-[11px] text-zinc-500">
                  <User className="h-3.5 w-3.5" />
                  <span>Organizer</span>
                </div>
                <p className="text-sm font-medium text-zinc-100">
                  {selectedEvent.organizerId?.name || selectedEvent.clubName}
                </p>
                {selectedEvent.organizerId?.email && (
                  <p className="truncate text-xs text-zinc-400">
                    {selectedEvent.organizerId.email}
                  </p>
                )}
              </div>

              <div className="bg-carbon-950/80 p-3.5">
                <div className="mb-1 flex items-center gap-1.5 text-[11px] text-zinc-500">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                  <span>Campus Clearance</span>
                </div>
                <p className="text-sm font-medium text-zinc-100">OSA Sanctioned</p>
                <p className="text-xs text-zinc-400">
                  {selectedEvent.deanApproval?.approvedBy?.name
                    ? `Approved by ${selectedEvent.deanApproval.approvedBy.name}`
                    : "Verified campus booking"}
                </p>
              </div>
            </div>

            <div className="surface-inset space-y-3 p-4">
              <SeatBar
                confirmed={selectedEvent.confirmedCount || 0}
                total={selectedEvent.requestedSeats}
                waitlisted={selectedEvent.registrationStats?.WAITLISTED || 0}
              />

              {selectedReg ? (
                <div className="flex items-center gap-2 rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
                  {selectedReg.status === "WAITLISTED" ? (
                    <Hourglass className="h-4 w-4 shrink-0 text-amber-400" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                  )}
                  <span>
                    {selectedReg.status === "CHECKED_IN"
                      ? "You attended this event. Your attendance certificate is available in My Tickets."
                      : selectedReg.status === "CONFIRMED"
                      ? "You already hold a confirmed seat and QR door pass for this event."
                      : "You are currently on the FIFO waitlist for this event."}
                  </span>
                </div>
              ) : (
                <div className="flex items-start gap-2 text-xs leading-relaxed text-zinc-400">
                  <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-zinc-500" />
                  <span>
                    {selectedIsFull
                      ? "All seats are currently taken. Confirming places you in the FIFO waitlist — you'll be promoted automatically if a spot opens."
                      : "Confirming locks your seat immediately and issues your unique QR door pass. Please cancel early if you can't attend to avoid a no-show strike."}
                  </span>
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
