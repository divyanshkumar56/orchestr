import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  CalendarCheck,
  CalendarPlus,
  ShieldCheck,
  Ticket,
  TrendingUp,
  Building2,
  BadgeCheck,
  Users,
  Clock,
  ArrowRight,
  CheckCircle2,
  Hourglass,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import api, { errMsg } from "../api/client";
import {
  PageHeader,
  StatCard,
  StatusBadge,
  StatusPipeline,
  SeatBar,
  EmptyState,
  LoadingGrid,
} from "../components/ui";
import { fmtDateTime, ROLE_LABELS, firstName } from "../utils/format";

export default function Dashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [recentBookings, setRecentBookings] = useState([]);
  const [myTickets, setMyTickets] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    async function loadData() {
      try {
        setLoading(true);
        if (user.role === "student") {
          const [eventsRes, ticketsRes] = await Promise.all([
            api.get("/bookings?status=APPROVED_OPEN"),
            api.get("/registrations/me"),
          ]);
          if (!isMounted) return;
          const openEvents = eventsRes.data.bookings || [];
          const tickets = ticketsRes.data.registrations || [];
          setRecentBookings(openEvents.slice(0, 4));
          setMyTickets(tickets);
          setStats({
            openEvents: openEvents.length,
            confirmedTickets: tickets.filter((t) => t.status === "CONFIRMED").length,
            waitlisted: tickets.filter((t) => t.status === "WAITLISTED").length,
            attended: tickets.filter((t) => t.status === "CHECKED_IN").length,
          });
        } else if (user.role === "organizer") {
          const myEventsRes = await api.get("/bookings?scope=mine");
          if (!isMounted) return;
          const mine = myEventsRes.data.bookings || [];
          setRecentBookings(mine.slice(0, 4));
          setStats({
            myEvents: mine.length,
            pendingApproval: mine.filter((b) =>
              ["PENDING_INCHARGE", "PENDING_OSA_DEAN"].includes(b.status)
            ).length,
            activeLocked: mine.filter((b) => b.status === "APPROVED_OPEN").length,
            totalAttendees: mine.reduce((sum, b) => sum + (b.confirmedCount || 0), 0),
          });
        } else if (user.role === "incharge") {
          const [inchargeRes, resourcesRes] = await Promise.all([
            api.get("/bookings?scope=incharge"),
            api.get("/resources?type=venue"),
          ]);
          if (!isMounted) return;
          const bookings = inchargeRes.data.bookings || [];
          setRecentBookings(bookings.slice(0, 4));
          setStats({
            pendingIncharge: bookings.filter((b) => b.status === "PENDING_INCHARGE").length,
            venuesManaged: (resourcesRes.data.resources || []).filter(
              (r) => r.inchargeId?._id === user._id || r.inchargeId === user._id
            ).length,
            approvedEvents: bookings.filter((b) =>
              ["PENDING_OSA_DEAN", "APPROVED_OPEN", "COMPLETED"].includes(b.status)
            ).length,
          });
        } else {
          const [bookingsRes, analyticsRes] = await Promise.all([
            api.get("/bookings"),
            api.get("/analytics").catch(() => ({ data: {} })),
          ]);
          if (!isMounted) return;
          const all = bookingsRes.data.bookings || [];
          setRecentBookings(all.slice(0, 4));
          const pendingDean = all.filter((b) => b.status === "PENDING_OSA_DEAN").length;
          const activeHolds = all.filter((b) =>
            ["PENDING_INCHARGE", "PENDING_OSA_DEAN", "APPROVED_OPEN"].includes(b.status)
          ).length;
          const statsData = analyticsRes.data || {};
          setStats({
            pendingDean,
            activeHolds,
            totalBookings: all.length,
            venueUtilizationCount: (statsData.venueUtilization || []).length,
          });
        }
      } catch (err) {
        console.error("Dashboard load failed:", errMsg(err));
      } finally {
        if (isMounted) setLoading(false);
      }
    }
    loadData();
    const isStudent = user.role === "student";
  const registeredEventMap = new Map();
  myTickets.forEach((t) => {
    if (t.eventId && t.status !== "CANCELLED") {
      registeredEventMap.set(t.eventId._id, t);
    }
  });
  const showRightColumn = !isStudent || myTickets.length > 0;

  return () => {
      isMounted = false;
    };
  }, [user]);

  const isStudent = user.role === "student";
  const registeredEventMap = new Map();
  myTickets.forEach((t) => {
    if (t.eventId && t.status !== "CANCELLED") {
      registeredEventMap.set(t.eventId._id, t);
    }
  });
  const showRightColumn = !isStudent || myTickets.length > 0;

  return (
    <div>
      <PageHeader
        eyebrow="Overview"
        title={`Welcome back, ${firstName(user.name)}`}
        subtitle={`${ROLE_LABELS[user.role]} · ${user.department || "Campus"}`}
        actions={
          <div className="flex items-center gap-2">
            {user.role === "organizer" && (
              <Link to="/book" className="btn btn-primary">
                <CalendarPlus className="h-4 w-4" /> Book a Venue
              </Link>
            )}
            {user.role === "student" && (
              <Link to="/events" className="btn btn-primary">
                <CalendarCheck className="h-4 w-4" /> Browse Events
              </Link>
            )}
            {["incharge", "osa_dean"].includes(user.role) && (
              <Link to="/approvals" className="btn btn-primary">
                <ShieldCheck className="h-4 w-4" /> Review Queue
              </Link>
            )}
            {user.role === "admin" && (
              <Link to="/catalog" className="btn btn-primary">
                <Building2 className="h-4 w-4" /> Manage Catalog
              </Link>
            )}
          </div>
        }
      />

      {/* Symmetric Connected 4-Column Stats Bar */}
      <section className="mb-8">
        {loading ? (
          <LoadingGrid count={4} className="h-28" />
        ) : (
          <div className="sym-grid sm:grid-cols-2 lg:grid-cols-4">
            {user.role === "student" && (
              <>
                <StatCard
                  connected
                  icon={CalendarCheck}
                  label="Open Events"
                  value={stats?.openEvents ?? 0}
                  badge={(stats?.openEvents ?? 0) > 0 ? { label: "Live", tone: "emerald" } : null}
                  hint="Ready for registration"
                  tone="emerald"
                  delay={0}
                />
                <StatCard
                  connected
                  icon={Ticket}
                  label="Confirmed Tickets"
                  value={stats?.confirmedTickets ?? 0}
                  hint="Door QR passes ready"
                  tone="sky"
                  delay={40}
                />
                <StatCard
                  connected
                  icon={Clock}
                  label="Waitlisted Spots"
                  value={stats?.waitlisted ?? 0}
                  badge={(stats?.waitlisted ?? 0) > 0 ? { label: "In queue", tone: "amber" } : null}
                  hint="Automatic FIFO promotion"
                  tone="amber"
                  delay={80}
                />
                <StatCard
                  connected
                  icon={BadgeCheck}
                  label="Certificates"
                  value={stats?.attended ?? 0}
                  hint="Attended & verified"
                  tone="violet"
                  delay={120}
                />
              </>
            )}

            {user.role === "organizer" && (
              <>
                <StatCard
                  connected
                  icon={CalendarPlus}
                  label="My Bookings"
                  value={stats?.myEvents ?? 0}
                  hint="All submitted requests"
                  tone="amber"
                  delay={0}
                />
                <StatCard
                  connected
                  icon={Clock}
                  label="Under Review"
                  value={stats?.pendingApproval ?? 0}
                  badge={
                    (stats?.pendingApproval ?? 0) > 0
                      ? { label: "Pending", tone: "amber" }
                      : { label: "All clear", tone: "emerald" }
                  }
                  hint="Provisional holds active"
                  tone="sky"
                  delay={40}
                />
                <StatCard
                  connected
                  icon={BadgeCheck}
                  label="Approved & Open"
                  value={stats?.activeLocked ?? 0}
                  badge={(stats?.activeLocked ?? 0) > 0 ? { label: "Live", tone: "emerald" } : null}
                  hint="Registrations live"
                  tone="emerald"
                  delay={80}
                />
                <StatCard
                  connected
                  icon={Users}
                  label="Confirmed Attendees"
                  value={stats?.totalAttendees ?? 0}
                  hint="Across open events"
                  tone="violet"
                  delay={120}
                />
              </>
            )}

            {user.role === "incharge" && (
              <>
                <StatCard
                  connected
                  icon={ShieldCheck}
                  label="Stage 1 Queue"
                  value={stats?.pendingIncharge ?? 0}
                  badge={
                    (stats?.pendingIncharge ?? 0) > 0
                      ? { label: "Needs review", tone: "amber" }
                      : { label: "All clear", tone: "emerald" }
                  }
                  hint="Awaiting your review"
                  tone="amber"
                  delay={0}
                />
                <StatCard
                  connected
                  icon={Building2}
                  label="Venues Assigned"
                  value={stats?.venuesManaged ?? 0}
                  hint="Under your custody"
                  tone="sky"
                  delay={40}
                />
                <StatCard
                  connected
                  icon={BadgeCheck}
                  label="Forwarded / Open"
                  value={stats?.approvedEvents ?? 0}
                  badge={
                    (stats?.approvedEvents ?? 0) > 0 ? { label: "Active", tone: "emerald" } : null
                  }
                  hint="Sent to Dean or open"
                  tone="emerald"
                  delay={80}
                />
                <StatCard
                  connected
                  icon={Clock}
                  label="Turnaround Lock"
                  value="15 min"
                  hint="Auto-reserved per slot"
                  tone="violet"
                  delay={120}
                />
              </>
            )}

            {["osa_dean", "admin"].includes(user.role) && (
              <>
                <StatCard
                  connected
                  icon={BadgeCheck}
                  label="Final Sign-Off Queue"
                  value={stats?.pendingDean ?? 0}
                  badge={
                    (stats?.pendingDean ?? 0) > 0
                      ? { label: "Action needed", tone: "indigo" }
                      : { label: "All clear", tone: "emerald" }
                  }
                  hint="Awaiting Dean sanction"
                  tone="violet"
                  delay={0}
                />
                <StatCard
                  connected
                  icon={Building2}
                  label="Active Venue Holds"
                  value={stats?.activeHolds ?? 0}
                  badge={(stats?.activeHolds ?? 0) > 0 ? { label: "Live", tone: "amber" } : null}
                  hint="Provisional + approved"
                  tone="amber"
                  delay={40}
                />
                <StatCard
                  connected
                  icon={TrendingUp}
                  label="Total Events"
                  value={stats?.totalBookings ?? 0}
                  hint="All recorded requests"
                  tone="emerald"
                  delay={80}
                />
                <StatCard
                  connected
                  icon={Users}
                  label="Utilized Venues"
                  value={stats?.venueUtilizationCount ?? 0}
                  hint="Active campus facilities"
                  tone="sky"
                  delay={120}
                />
              </>
            )}
          </div>
        )}
      </section>

      {/* Main Content Area */}
      <div className="grid gap-7 lg:grid-cols-3">
        <section className={showRightColumn ? "lg:col-span-2" : "lg:col-span-3"}>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold text-zinc-100">
              {user.role === "student"
                ? "Open Campus Events"
                : user.role === "organizer"
                ? "Your Recent Bookings"
                : "Recent Campus Bookings"}
            </h2>
            <Link
              to={
                user.role === "student"
                  ? "/events"
                  : user.role === "organizer"
                  ? "/my-events"
                  : "/approvals"
              }
              className="flex items-center gap-1 text-xs font-medium text-amber-400 hover:text-amber-300"
            >
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {loading ? (
            <LoadingGrid count={3} />
          ) : recentBookings.length === 0 ? (
            <EmptyState
              icon={CalendarCheck}
              title="No events to show right now"
              message={
                user.role === "organizer"
                  ? "You haven't submitted any venue requests yet."
                  : "Check back soon for newly approved campus events."
              }
              action={
                user.role === "organizer" ? (
                  <Link to="/book" className="btn btn-primary btn-sm">
                    Book a Venue
                  </Link>
                ) : null
              }
            />
          ) : (
            <div className="space-y-4">
              {recentBookings.map((b) => {
                const existingReg = isStudent ? registeredEventMap.get(b._id) : null;
                const isFull = (b.confirmedCount || 0) >= b.requestedSeats;
                return (
                <div key={b._id} className="glass glass-hover p-5">
                  <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-semibold text-zinc-100">{b.title}</h3>
                        {!isStudent && <StatusBadge status={b.status} />}
                      </div>
                      <p className="mt-1 text-xs text-zinc-400">
                        <span className="font-medium text-amber-300">{b.clubName}</span> ·{" "}
                        {b.venueId?.name || "Campus Venue"} ({b.venueId?.building || "Main"})
                      </p>
                    </div>
                    <span className="font-mono text-xs text-zinc-500">
                      {fmtDateTime(b.startTime)}
                    </span>
                  </div>

                  {!isStudent && (
                    <div className="my-4">
                      <StatusPipeline booking={b} />
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-800/80 pt-3.5">
                    <div className="w-full sm:w-1/2">
                      <SeatBar
                        confirmed={b.confirmedCount || 0}
                        total={b.requestedSeats}
                        waitlisted={b.registrationStats?.WAITLISTED || 0}
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      {isStudent && b.status === "APPROVED_OPEN" && (
                        existingReg ? (
                          <div className="flex items-center gap-3">
                            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-200">
                              {existingReg.status === "WAITLISTED" ? (
                                <Hourglass className="h-3.5 w-3.5 text-amber-400" />
                              ) : (
                                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                              )}
                              {existingReg.status === "CHECKED_IN"
                                ? "Checked In"
                                : existingReg.status === "CONFIRMED"
                                ? "Confirmed"
                                : "Waitlisted"}
                            </span>
                            <Link
                              to="/tickets"
                              className="inline-flex items-center gap-1 text-xs font-medium text-amber-400 hover:text-amber-300"
                            >
                              View <ArrowRight className="h-3 w-3" />
                            </Link>
                          </div>
                        ) : isFull ? (
                          <Link to="/events" className="btn btn-ghost btn-sm">
                            <Hourglass className="h-3.5 w-3.5 text-amber-400" /> Join Waitlist
                          </Link>
                        ) : (
                          <Link to="/events" className="btn btn-primary btn-sm">
                            Register Seat
                          </Link>
                        )
                      )}
                      {user.role === "organizer" && b.status === "APPROVED_OPEN" && (
                        <Link to={`/my-events/${b._id}/scanner`} className="btn btn-primary btn-sm">
                          Door Scanner
                        </Link>
                      )}
                      {["incharge", "osa_dean", "admin"].includes(user.role) && (
                        <Link to="/approvals" className="btn btn-ghost btn-sm">
                          Review
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Right Column */}
        {showRightColumn && (
          <section className="space-y-6">
            {!isStudent && (
              <div className="glass p-5">
                <h3 className="mb-3 text-sm font-semibold text-zinc-100">Shortcuts</h3>
                <div className="space-y-2">
                  {user.role === "organizer" && (
                    <>
                      <Link
                        to="/book"
                        className="flex items-center justify-between rounded-lg border border-zinc-800 bg-carbon-950/70 px-3.5 py-2.5 text-xs font-medium text-zinc-200 transition hover:border-zinc-700 hover:bg-carbon-850"
                      >
                        <span className="flex items-center gap-2.5">
                          <CalendarPlus className="h-4 w-4 text-amber-400" /> Request Venue Booking
                        </span>
                        <ArrowRight className="h-3.5 w-3.5 text-zinc-500" />
                      </Link>
                      <Link
                        to="/my-events"
                        className="flex items-center justify-between rounded-lg border border-zinc-800 bg-carbon-950/70 px-3.5 py-2.5 text-xs font-medium text-zinc-200 transition hover:border-zinc-700 hover:bg-carbon-850"
                      >
                        <span className="flex items-center gap-2.5">
                          <CalendarCheck className="h-4 w-4 text-emerald-400" /> Door Scanners &amp;
                          Rosters
                        </span>
                        <ArrowRight className="h-3.5 w-3.5 text-zinc-500" />
                      </Link>
                    </>
                  )}

                  {["incharge", "osa_dean", "admin"].includes(user.role) && (
                    <>
                      <Link
                        to="/approvals"
                        className="flex items-center justify-between rounded-lg border border-zinc-800 bg-carbon-950/70 px-3.5 py-2.5 text-xs font-medium text-zinc-200 transition hover:border-zinc-700 hover:bg-carbon-850"
                      >
                        <span className="flex items-center gap-2.5">
                          <ShieldCheck className="h-4 w-4 text-sky-400" /> Pending Approvals Queue
                        </span>
                        <ArrowRight className="h-3.5 w-3.5 text-zinc-500" />
                      </Link>
                      {["osa_dean", "admin"].includes(user.role) && (
                        <Link
                          to="/analytics"
                          className="flex items-center justify-between rounded-lg border border-zinc-800 bg-carbon-950/70 px-3.5 py-2.5 text-xs font-medium text-zinc-200 transition hover:border-zinc-700 hover:bg-carbon-850"
                        >
                          <span className="flex items-center gap-2.5">
                            <TrendingUp className="h-4 w-4 text-indigo-400" /> Campus Analytics
                          </span>
                          <ArrowRight className="h-3.5 w-3.5 text-zinc-500" />
                        </Link>
                      )}
                      <Link
                        to="/catalog"
                        className="flex items-center justify-between rounded-lg border border-zinc-800 bg-carbon-950/70 px-3.5 py-2.5 text-xs font-medium text-zinc-200 transition hover:border-zinc-700 hover:bg-carbon-850"
                      >
                        <span className="flex items-center gap-2.5">
                          <Building2 className="h-4 w-4 text-amber-400" /> Venue &amp; Gear Catalog
                        </span>
                        <ArrowRight className="h-3.5 w-3.5 text-zinc-500" />
                      </Link>
                    </>
                  )}
                </div>
              </div>
            )}

            {isStudent && myTickets.length > 0 && (
              <div>
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="text-base font-semibold text-zinc-100">Recent Passes</h2>
                  <Link
                    to="/tickets"
                    className="flex items-center gap-1 text-xs font-medium text-amber-400 hover:text-amber-300"
                  >
                    View all <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
                <div className="glass p-4">
                  <div className="space-y-2">
                    {myTickets.slice(0, 3).map((t) => (
                      <Link
                        key={t._id}
                        to="/tickets"
                        className="flex items-center justify-between gap-2 rounded-lg border border-zinc-800 bg-carbon-950/70 px-3.5 py-2.5 text-xs transition hover:border-zinc-700 hover:bg-carbon-850"
                      >
                        <div className="min-w-0 pr-1">
                          <p className="truncate font-semibold text-zinc-100">
                            {t.eventId?.title}
                          </p>
                          <p className="mt-0.5 truncate font-mono text-[11px] text-zinc-500">
                            {fmtDateTime(t.eventId?.startTime)}
                          </p>
                        </div>
                        <StatusBadge status={t.status} />
                      </Link>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
