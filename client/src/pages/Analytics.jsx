import { useEffect, useState } from "react";
import {
  Users,
  Building2,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  Activity,
  Award,
} from "lucide-react";
import { useToast } from "../context/ToastContext";
import api, { errMsg } from "../api/client";
import { PageHeader, StatCard, EmptyState, LoadingGrid } from "../components/ui";
import { fmtRelative } from "../utils/format";

export default function Analytics() {
  const toast = useToast();

  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [auditFilter, setAuditFilter] = useState("all");

  async function loadAnalytics() {
    try {
      setLoading(true);
      const res = await api.get("/analytics");
      setAnalytics(res.data);
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAnalytics();
  }, []);

  const eventStats = analytics?.eventAttendanceStats || [];
  const venueStats = analytics?.venueUtilization || [];
  const auditLogs = analytics?.recentAuditLogs || [];

  const totalCheckedIn = eventStats.reduce((sum, e) => sum + (e.checkedInCount || 0), 0);
  const totalNoShows = eventStats.reduce((sum, e) => sum + (e.noShowCount || 0), 0);
  const totalWaitlisted = eventStats.reduce((sum, e) => sum + (e.waitlistedCount || 0), 0);
  const totalPromoted = eventStats.reduce((sum, e) => sum + (e.promotedFromWaitlistCount || 0), 0);
  const avgAttendancePct =
    eventStats.length > 0
      ? Math.round(
          eventStats.reduce((sum, e) => sum + (e.attendanceRatePct || 0), 0) /
            eventStats.length
        )
      : 0;
  const maxVenueHours = Math.max(
    ...venueStats.map((v) => Number(v.totalBookedHours) || 0),
    1
  );

  function matchesAuditFilter(log, key) {
    const act = log.action || "";
    if (key === "approvals") return /APPROVED/.test(act);
    if (key === "checkins") return /CHECKIN|MANUAL_DOOR_OVERRIDE/.test(act);
    if (key === "cancellations") return /DELETE|REJECT|CANCEL|NO_SHOW/.test(act);
    return true;
  }

  const auditFilterCounts = {
    all: auditLogs.length,
    approvals: auditLogs.filter((l) => matchesAuditFilter(l, "approvals")).length,
    checkins: auditLogs.filter((l) => matchesAuditFilter(l, "checkins")).length,
    cancellations: auditLogs.filter((l) => matchesAuditFilter(l, "cancellations")).length,
  };
  const filteredAuditLogs = auditLogs.filter((l) => matchesAuditFilter(l, auditFilter));

  return (
    <div>
      <PageHeader
        eyebrow="Analytics"
        title="Campus Event & Venue Analytics"
        subtitle="Attendance turnout, no-show rates, waitlist conversions, and append-only audit logs."
      />

      {loading ? (
        <LoadingGrid count={4} className="h-28" />
      ) : (
        <>
          <div className="sym-grid mb-8 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              connected
              icon={CheckCircle2}
              label="Overall Turnout Rate"
              value={`${avgAttendancePct}%`}
              hint="Checked-in vs total confirmed"
              tone="amber"
              delay={0}
            />
            <StatCard
              connected
              icon={Users}
              label="Verified Door Check-Ins"
              value={totalCheckedIn}
              hint="Duplicate-free door entries"
              tone="emerald"
              delay={40}
            />
            <StatCard
              connected
              icon={XCircle}
              label="Flagged No-Shows"
              value={totalNoShows}
              hint="Unscanned seats on close"
              tone="rose"
              delay={80}
            />
            <StatCard
              connected
              icon={Award}
              label="Waitlist Promotions"
              value={totalPromoted}
              hint={`From ${totalWaitlisted} total waitlisted`}
              tone="violet"
              delay={120}
            />
          </div>

          <div className="mb-8 grid gap-7 lg:grid-cols-3">
            {/* Event Attendance Breakdown */}
            <div className="glass p-6 lg:col-span-2">
              <div className="mb-5 flex items-center justify-between border-b border-zinc-800 pb-4">
                <div>
                  <h3 className="text-sm font-semibold text-zinc-100">
                    Event Turnout &amp; Conversion Rates
                  </h3>
                  <p className="mt-0.5 text-xs text-zinc-400">
                    Attendee check-in and no-show performance per event
                  </p>
                </div>
                <span className="font-mono text-xs text-zinc-500">
                  {eventStats.length} {eventStats.length === 1 ? "event" : "events"}
                </span>
              </div>

              {eventStats.length === 0 ? (
                <EmptyState
                  icon={Activity}
                  title="No registration statistics yet"
                  message="Once students register and door check-ins begin, turnout analytics will appear here."
                />
              ) : (
                <div className="space-y-3.5">
                  {eventStats.map((e) => (
                    <div
                      key={e._id}
                      className="space-y-3 rounded-xl border border-zinc-800 bg-carbon-950/70 p-4"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h4 className="text-sm font-semibold text-zinc-100">{e.eventTitle}</h4>
                          <p className="text-xs text-zinc-400">
                            <span className="text-amber-300">{e.clubName}</span> · Allotted:{" "}
                            {e.requestedSeats} seats
                          </p>
                        </div>
                        <span className="shrink-0 whitespace-nowrap font-mono text-xs font-semibold text-emerald-400">
                          {e.attendanceRatePct}% turnout
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-3 border-t border-zinc-800/80 pt-2.5 text-xs sm:grid-cols-4 sm:gap-2">
                        <div>
                          <span className="block text-[10.5px] text-zinc-500">Checked-In</span>
                          <span className="font-mono text-sm font-semibold text-emerald-400 tabular-nums">
                            {e.checkedInCount}
                          </span>
                        </div>
                        <div>
                          <span className="block text-[10.5px] text-zinc-500">Pending Door</span>
                          <span className="font-mono text-sm font-semibold text-zinc-200 tabular-nums">
                            {e.confirmedUnscannedCount}
                          </span>
                        </div>
                        <div>
                          <span className="block text-[10.5px] text-zinc-500">No-Shows</span>
                          <span className="font-mono text-sm font-semibold text-rose-400 tabular-nums">
                            {e.noShowCount}
                          </span>
                        </div>
                        <div>
                          <span className="block text-[10.5px] text-zinc-500">FIFO Promoted</span>
                          <span className="font-mono text-sm font-semibold text-indigo-300 tabular-nums">
                            {e.promotedFromWaitlistCount}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Venue Utilization Leaderboard */}
            <div className="glass flex flex-col justify-between p-6">
              <div>
                <div className="mb-5 flex items-center justify-between border-b border-zinc-800 pb-4">
                  <h3 className="text-sm font-semibold text-zinc-100">Venue Utilization</h3>
                  <Building2 className="h-4 w-4 text-amber-400" />
                </div>

                {venueStats.length === 0 ? (
                  <p className="py-10 text-center text-xs text-zinc-500">
                    No approved venue bookings recorded yet
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {venueStats.map((v, i) => {
                      const hours = Number(v.totalBookedHours) || 0;
                      const pct = Math.min(100, Math.round((hours / maxVenueHours) * 100));
                      return (
                        <div
                          key={v._id}
                          className="space-y-2.5 rounded-xl border border-zinc-800 bg-carbon-950/70 p-3 text-xs"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex min-w-0 items-center gap-3">
                              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-zinc-800 bg-carbon-900 font-mono text-[10.5px] font-semibold text-amber-300">
                                #{i + 1}
                              </span>
                              <div className="min-w-0">
                                <p className="truncate font-semibold text-zinc-100">
                                  {v.venueName}
                                </p>
                                <p className="text-[11px] text-zinc-400">
                                  {v.capacity} seats · {v.totalEvents}{" "}
                                  {v.totalEvents === 1 ? "event" : "events"}
                                </p>
                              </div>
                            </div>
                            <span className="shrink-0 font-mono font-semibold text-zinc-200 tabular-nums">
                              {v.totalBookedHours} hrs
                            </span>
                          </div>
                          <div className="h-1.5 overflow-hidden rounded-full bg-zinc-800">
                            <div
                              className="animate-bar-fill h-full rounded-full bg-amber-400 transition-all duration-500"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="mt-6 rounded-xl border border-zinc-800 bg-carbon-950/70 p-3.5 text-[11px] leading-relaxed text-zinc-400">
                Aggregates total scheduled hours across approved and completed bookings.
              </div>
            </div>
          </div>

          {/* Immutable Audit Log Feed */}
          <div className="glass p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 pb-4">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="h-4 w-4 text-sky-400" />
                <div>
                  <h3 className="text-sm font-semibold text-zinc-100">Audit Trail</h3>
                  <p className="mt-0.5 text-xs text-zinc-400">
                    Append-only log of approvals, cancellations, and check-ins
                  </p>
                </div>
              </div>
              <span className="font-mono text-xs text-zinc-500">
                {auditFilter === "all"
                  ? `Last ${auditLogs.length} events`
                  : `${filteredAuditLogs.length} of ${auditLogs.length} shown`}
              </span>
            </div>

            {auditLogs.length > 0 && (
              <div className="mb-4 inline-flex max-w-full flex-wrap items-center gap-1 rounded-xl border border-zinc-800 bg-carbon-950 p-1">
                {[
                  { key: "all", label: `All (${auditFilterCounts.all})` },
                  { key: "approvals", label: `Approvals (${auditFilterCounts.approvals})` },
                  { key: "checkins", label: `Check-Ins (${auditFilterCounts.checkins})` },
                  {
                    key: "cancellations",
                    label: `Cancels / Rejects (${auditFilterCounts.cancellations})`,
                  },
                ].map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setAuditFilter(tab.key)}
                    className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                      auditFilter === tab.key
                        ? "bg-zinc-100 font-semibold text-zinc-950"
                        : "text-zinc-400 hover:bg-carbon-800 hover:text-zinc-100"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            )}

            {auditLogs.length === 0 ? (
              <p className="py-6 text-center text-xs text-zinc-500">No system actions logged yet</p>
            ) : filteredAuditLogs.length === 0 ? (
              <p className="py-6 text-center text-xs text-zinc-500">
                No audit events match this filter
              </p>
            ) : (
              <div className="relative">
                <div className="max-h-96 space-y-2 overflow-y-auto pb-6 pr-1">
                  {filteredAuditLogs.map((log) => {
                    const act = log.action || "";
                    const dotCls = /DELETE|REJECT|CANCEL|NO_SHOW/.test(act)
                      ? "bg-rose-400"
                      : /MANUAL_DOOR_OVERRIDE|BOOKING|CREATED|HOLD/.test(act)
                      ? "bg-amber-400"
                      : /APPROVED|CHECKIN|PROMOTED/.test(act)
                      ? "bg-emerald-400"
                      : "bg-sky-400";
                    return (
                      <div
                        key={log._id}
                        className="flex flex-col justify-between gap-2 rounded-lg border border-zinc-800/80 bg-carbon-950/70 px-3.5 py-2.5 text-xs sm:flex-row sm:items-center"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${dotCls}`} />
                          <span className="font-mono text-[11px] font-semibold text-zinc-200">
                            {log.action}
                          </span>
                          <span className="text-zinc-500">by</span>
                          <span className="truncate font-medium text-zinc-300">
                            {log.actorId?.name || "System"} ({log.actorRole})
                          </span>
                          {log.previousStatus && log.newStatus && (
                            <span className="hidden font-mono text-[11px] text-zinc-500 md:inline">
                              ({log.previousStatus} →{" "}
                              <span className="font-semibold text-zinc-200">{log.newStatus}</span>)
                            </span>
                          )}
                        </div>
                        <span className="shrink-0 font-mono text-[11px] text-zinc-500">
                          {fmtRelative(log.createdAt)}
                        </span>
                      </div>
                    );
                  })}
                </div>
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-carbon-900 to-transparent" />
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
