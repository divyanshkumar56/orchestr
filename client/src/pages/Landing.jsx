import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  BadgeCheck,
  Building2,
  Check,
  Clock,
  Crown,
  FileCheck2,
  GraduationCap,
  Megaphone,
  ShieldCheck,
  Users,
} from "lucide-react";
import Logo from "../components/Logo";
import { Reveal, SpotlightCard } from "../components/motion";

const VENUE_BOARDS = [
  {
    id: "exploretorium",
    name: "Exploretorium",
    block: "Explore Hub",
    capacity: 500,
    incharge: "Prof. Rohan Verma",
    featured: {
      title: "Winter Hack & Demo Day",
      club: "Coding Ninjas",
      window: "2:00 – 5:00 PM",
      bufferUntil: "+15m gap",
      status: "Approved · Open",
      statusCls: "bg-emerald-500/10 text-emerald-300 ring-emerald-500/25",
      stage: 3,
      gear: "4× Wireless Mics · 1× PA Sound System",
      confirmed: 460,
      seats: 500,
      waitlist: 0,
    },
    daySlots: [
      { time: "10:00 AM – 12:15 PM", title: "IEEE Guest Lecture", state: "Confirmed" },
      { time: "2:00 PM – 5:15 PM", title: "Winter Hack & Demo Day", state: "Confirmed" },
    ],
  },
  {
    id: "turing",
    name: "Turing Seminar Hall",
    block: "Turing Block",
    capacity: 150,
    incharge: "Prof. Rohan Verma",
    featured: {
      title: "System Design Workshop",
      club: "ACM Student Chapter",
      window: "11:00 AM – 1:00 PM",
      bufferUntil: "+15m gap",
      status: "Awaiting Dean",
      statusCls: "bg-indigo-500/10 text-indigo-300 ring-indigo-500/25",
      stage: 2,
      gear: "2× Wireless Mics · 1× 4K Laser Projector",
      confirmed: 0,
      seats: 150,
      waitlist: 0,
    },
    daySlots: [
      { time: "11:00 AM – 1:15 PM", title: "System Design Workshop", state: "Pending" },
      { time: "3:00 PM – 4:45 PM", title: "Robotics Orientation", state: "Confirmed" },
    ],
  },
  {
    id: "sportorium",
    name: "Sportorium",
    block: "Indoor Sports Complex",
    capacity: 400,
    incharge: "Prof. Rohan Verma",
    featured: {
      title: "Inter-Block Esports Finals",
      club: "Gaming Guild",
      window: "4:00 – 7:30 PM",
      bufferUntil: "+15m gap",
      status: "Approved · Open",
      statusCls: "bg-emerald-500/10 text-emerald-300 ring-emerald-500/25",
      stage: 3,
      gear: "1× LED Video Wall · 3× Wireless Mics",
      confirmed: 400,
      seats: 400,
      waitlist: 34,
    },
    daySlots: [
      { time: "4:00 PM – 7:45 PM", title: "Inter-Block Esports Finals", state: "Confirmed" },
    ],
  },
];

const CAMPUS_VENUES = [
  { name: "Alpha Ground", block: "Main Campus Lawn", capacity: "1,000" },
  { name: "Beta Ground", block: "South Campus Lawn", capacity: "800" },
  { name: "Exploretorium", block: "Explore Hub", capacity: "500" },
  { name: "Sportorium", block: "Indoor Sports Complex", capacity: "400" },
  { name: "Explore Stars", block: "Explore Hub", capacity: "300" },
  { name: "Turing Block — Seminar Hall", block: "Turing Block", capacity: "150" },
  { name: "Babbage Block — Seminar Hall", block: "Babbage Block", capacity: "120" },
  { name: "Newton Block — Conference Hall", block: "Newton Block", capacity: "100" },
];

const SAFEGUARDS = [
  {
    num: "01 / Clash Prevention",
    title: "15-minute cleanup gaps & shared gear stock",
    desc: "Every booking reserves a 15-minute setup/cleanup buffer and locks only the exact microphone or projector units needed — leaving remaining stock free for other clubs.",
    icon: Clock,
    iconCls: "text-amber-400",
  },
  {
    num: "02 / Two-Step Approval",
    title: "Venue In-Charge → OSA Dean sign-off",
    desc: "Stage 1 routes to the faculty in-charge of that room or lab to verify readiness; Stage 2 goes to the OSA Dean to sanction the event and open student registrations.",
    icon: ShieldCheck,
    iconCls: "text-sky-400",
  },
  {
    num: "03 / Waitlist & Capacity",
    title: "Zero overbooking + auto FIFO waitlist",
    desc: "Seat caps match physical room capacity. Once full, extra signups join a FIFO waitlist and automatically promote into a confirmed QR pass when someone cancels.",
    icon: Users,
    iconCls: "text-emerald-400",
  },
  {
    num: "04 / QR & Certificates",
    title: "Single-use door QR & signed PDF certificates",
    desc: "Door scanners block reused QR screenshots on the spot. Checked-in attendees unlock an HMAC-signed A4 PDF certificate with a public verification link.",
    icon: FileCheck2,
    iconCls: "text-indigo-400",
  },
];

const ROLES = [
  {
    role: "Student",
    desc: "Register for open events, carry QR entry passes, and download verified PDF certificates.",
    icon: GraduationCap,
    pill: "bg-emerald-500/10 text-emerald-300 ring-emerald-500/25",
    dot: "bg-emerald-400",
  },
  {
    role: "Club Organizer",
    desc: "Book campus venues and exact gear units, track approvals, and scan passes at the door.",
    icon: Megaphone,
    pill: "bg-amber-500/10 text-amber-300 ring-amber-500/25",
    dot: "bg-amber-400",
  },
  {
    role: "Venue In-Charge",
    desc: "Verify readiness and stock for assigned halls, labs, and grounds before forwarding.",
    icon: ShieldCheck,
    pill: "bg-sky-500/10 text-sky-300 ring-sky-500/25",
    dot: "bg-sky-400",
  },
  {
    role: "OSA Dean",
    desc: "Sanction final room locks, open student seats, and monitor campus turnout analytics.",
    icon: BadgeCheck,
    pill: "bg-indigo-500/10 text-indigo-300 ring-indigo-500/25",
    dot: "bg-indigo-400",
  },
  {
    role: "Admin",
    desc: "Maintain the campus venue catalog, shared equipment stock, and faculty assignments.",
    icon: Crown,
    pill: "bg-rose-500/10 text-rose-300 ring-rose-500/25",
    dot: "bg-rose-400",
  },
];

export default function Landing() {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const board = VENUE_BOARDS[selectedIdx];
  const f = board.featured;
  const pct = Math.min(100, Math.round((f.confirmed / f.seats) * 100));

  return (
    <div className="min-h-screen bg-carbon-950 text-zinc-200">
      {/* Top bar */}
      <header className="sticky top-0 z-30 border-b border-zinc-800/80 bg-carbon-950/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3.5 sm:px-8">
          <Link to="/" className="flex items-center gap-2.5">
            <Logo size={28} />
            <span className="font-display text-base font-bold tracking-tight text-zinc-100">
              Orchestr
            </span>
          </Link>

          <nav className="hidden items-center gap-7 text-sm font-medium text-zinc-400 md:flex">
            <a href="#preview" className="transition hover:text-zinc-100">
              Live Preview
            </a>
            <a href="#architecture" className="transition hover:text-zinc-100">
              Workflow
            </a>
            <a href="#spaces" className="transition hover:text-zinc-100">
              Venues
            </a>
            <a href="#roles" className="transition hover:text-zinc-100">
              Roles
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <Link to="/login" className="btn btn-ghost btn-sm">
              Sign in
            </Link>
            <Link to="/login" className="btn btn-primary btn-sm">
              Open Portal <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </header>

      {/* Clean, airy centered hero with subtle architectural grid fade */}
      <section className="relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage:
              "linear-gradient(to right, rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.06) 1px, transparent 1px)",
            backgroundSize: "56px 56px",
            maskImage: "radial-gradient(ellipse 72% 65% at 50% 28%, black 18%, transparent 78%)",
            WebkitMaskImage:
              "radial-gradient(ellipse 72% 65% at 50% 28%, black 18%, transparent 78%)",
          }}
        />

        <div className="relative mx-auto max-w-6xl px-5 pb-14 pt-20 text-center sm:px-8 sm:pb-16 sm:pt-28">
          <div
            className="animate-hero inline-flex items-center gap-2 rounded-full border border-zinc-800 bg-carbon-900/90 px-3.5 py-1 font-mono text-[11px] text-zinc-400"
            style={{ animationDelay: "0ms" }}
          >
            <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
            Chitkara University Punjab · Campus Operations
          </div>

          <h1
            className="animate-hero mx-auto mt-6 max-w-4xl font-display text-4xl font-extrabold leading-[1.06] tracking-[-0.035em] text-zinc-100 sm:text-5xl md:text-[3.85rem]"
            style={{ animationDelay: "80ms" }}
          >
            Every campus venue,
            <br />
            <span className="text-zinc-500">coordinated in one place.</span>
          </h1>

          <p
            className="animate-hero mx-auto mt-5 max-w-2xl text-base leading-relaxed text-zinc-400 sm:text-lg"
            style={{ animationDelay: "160ms" }}
          >
            Reserve campus halls and gear without double-booking, get two-step faculty sign-off,
            and verify real attendance at the door.
          </p>

          <div
            className="animate-hero mt-8 flex flex-wrap items-center justify-center gap-3"
            style={{ animationDelay: "230ms" }}
          >
            <Link to="/login" className="btn btn-amber px-6 py-2.5 text-sm">
              Launch Workspace <ArrowRight className="h-4 w-4" />
            </Link>
            <a href="#preview" className="btn btn-ghost px-6 py-2.5 text-sm">
              Explore live board
            </a>
          </div>
        </div>
      </section>

      {/* Wide Symmetric Interactive Live Venue Board (aligned with max-w-6xl spine) */}
      <section id="preview" className="scroll-mt-24 mx-auto max-w-6xl px-5 pb-24 sm:px-8">
        <div
          className="animate-hero overflow-hidden rounded-2xl border border-zinc-800 bg-carbon-900 shadow-card"
          style={{ animationDelay: "300ms" }}
        >
          {/* Subtle top specular highlight */}
          <div className="h-px w-full bg-gradient-to-r from-transparent via-amber-400/65 to-transparent" />

          {/* Showcase header bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800/80 px-5 py-3.5 sm:px-6">
            <div className="flex items-center gap-2.5">
              <Building2 className="h-4 w-4 text-amber-400" />
              <span className="text-xs font-semibold text-zinc-200">Live Venue Board</span>
              <span className="hidden text-xs text-zinc-500 sm:inline">
                · Click a space to inspect today&apos;s holds
              </span>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {VENUE_BOARDS.map((v, i) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setSelectedIdx(i)}
                  className={`rounded-lg px-3 py-1 text-xs font-medium transition ${
                    selectedIdx === i
                      ? "bg-zinc-100 font-semibold text-zinc-950"
                      : "bg-carbon-850 text-zinc-400 hover:bg-carbon-800 hover:text-zinc-200"
                  }`}
                >
                  {v.name}
                </button>
              ))}
            </div>
          </div>

          {/* Symmetric 2-column split */}
          <div
            key={board.id}
            className="grid animate-fade-up divide-y divide-zinc-800/80 lg:grid-cols-[1.4fr_1fr] lg:divide-x lg:divide-y-0"
          >
            {/* Left: Main active booking preview */}
            <div className="flex flex-col justify-between p-6 sm:p-7">
              <div>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="font-mono text-[11px] font-medium text-amber-400">{f.club}</p>
                    <h3 className="mt-1 text-lg font-bold tracking-tight text-zinc-100">
                      {f.title}
                    </h3>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium ring-1 ring-inset ${f.statusCls}`}
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-current" />
                    {f.status}
                  </span>
                </div>

                {/* 3-step approval chain */}
                <div className="my-5 flex items-center border-y border-zinc-800/80 py-4">
                  {["Hold Placed", "In-Charge", "OSA Dean"].map((stepLabel, idx) => {
                    const done = idx < f.stage;
                    return (
                      <div key={stepLabel} className="flex flex-1 items-center last:flex-none">
                        <div className="flex items-center gap-2">
                          <span
                            className={`flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-semibold ${
                              done
                                ? "bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/40"
                                : "bg-carbon-800 text-zinc-500 ring-1 ring-zinc-700"
                            }`}
                          >
                            {done ? <Check className="h-3 w-3" /> : idx + 1}
                          </span>
                          <span
                            className={`text-xs font-medium ${
                              done ? "text-zinc-200" : "text-zinc-500"
                            }`}
                          >
                            {stepLabel}
                          </span>
                        </div>
                        {idx < 2 && (
                          <span
                            className={`mx-3 h-px flex-1 ${
                              idx + 1 < f.stage ? "bg-emerald-500/40" : "bg-zinc-800"
                            }`}
                          />
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-zinc-300">
                  <div className="flex items-center gap-1.5 whitespace-nowrap">
                    <Clock className="h-3.5 w-3.5 shrink-0 text-zinc-500" />
                    <span className="font-mono">{f.window}</span>
                    <span className="text-zinc-500">({f.bufferUntil})</span>
                  </div>
                  <div className="flex items-center gap-1.5 whitespace-nowrap">
                    <Building2 className="h-3.5 w-3.5 shrink-0 text-zinc-500" />
                    <span>
                      {board.block} · {board.capacity} seats
                    </span>
                  </div>
                </div>

                <p className="mt-2.5 font-mono text-[11px] text-zinc-400">Gear: {f.gear}</p>
              </div>

              <div className="mt-5 border-t border-zinc-800/80 pt-4">
                {f.stage === 3 ? (
                  <>
                    <div className="mb-1.5 flex items-center justify-between text-xs">
                      <span className="text-zinc-400">
                        <span className="font-semibold text-zinc-100 tabular-nums">
                          {f.confirmed}
                        </span>{" "}
                        / {f.seats} seats registered
                      </span>
                      <span
                        className={
                          f.waitlist > 0 ? "font-medium text-amber-300" : "text-emerald-400"
                        }
                      >
                        {f.waitlist > 0
                          ? `Full · ${f.waitlist} on FIFO waitlist`
                          : `${f.seats - f.confirmed} seats open`}
                      </span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-zinc-800">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          f.waitlist > 0 ? "bg-amber-400" : "bg-emerald-400"
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </>
                ) : (
                  <div className="flex items-center justify-between text-xs text-zinc-400">
                    <span>Student registrations open once OSA Dean sanctions the slot.</span>
                    <span className="font-mono text-indigo-300">Stage 2 / 2</span>
                  </div>
                )}
              </div>
            </div>

            {/* Right: Today's timeline & venue custody */}
            <div className="flex flex-col justify-between gap-4 bg-carbon-950/45 p-6 sm:p-7">
              <div>
                <p className="font-mono text-[10.5px] uppercase tracking-wider text-zinc-500">
                  Today&apos;s Occupied Slots
                </p>
                <div className="mt-3 divide-y divide-zinc-800/80 rounded-xl border border-zinc-800 bg-carbon-900">
                  {board.daySlots.map((slot) => (
                    <div key={slot.time} className="px-4 py-3 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono font-semibold text-zinc-200 tabular-nums">
                          {slot.time}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 text-[10.5px] font-medium ${
                            slot.state === "Confirmed" ? "text-emerald-400" : "text-amber-300"
                          }`}
                        >
                          <span className="h-1.5 w-1.5 rounded-full bg-current" />
                          {slot.state}
                        </span>
                      </div>
                      <p className="mt-1 text-zinc-400">{slot.title}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-zinc-800/80 pt-3.5 text-xs">
                <span className="text-zinc-500">Assigned In-Charge</span>
                <span className="font-medium text-zinc-200">{board.incharge}</span>
              </div>
            </div>
          </div>

          {/* Symmetric 3-column operational highlights bar */}
          <div className="grid divide-y divide-zinc-800/80 border-t border-zinc-800/80 bg-carbon-950/60 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            <div className="px-6 py-3.5">
              <p className="font-mono text-[10.5px] uppercase tracking-wider text-zinc-500">
                Turnaround Lock
              </p>
              <p className="mt-0.5 text-sm font-semibold text-zinc-100">
                +15 min <span className="font-normal text-zinc-400">auto cleanup gap</span>
              </p>
            </div>
            <div className="px-6 py-3.5">
              <p className="font-mono text-[10.5px] uppercase tracking-wider text-zinc-500">
                Approval Chain
              </p>
              <p className="mt-0.5 text-sm font-semibold text-zinc-100">
                2-Stage <span className="font-normal text-zinc-400">In-Charge → OSA Dean</span>
              </p>
            </div>
            <div className="px-6 py-3.5">
              <p className="font-mono text-[10.5px] uppercase tracking-wider text-zinc-500">
                Attendance Proof
              </p>
              <p className="mt-0.5 text-sm font-semibold text-zinc-100">
                HMAC-256 <span className="font-normal text-zinc-400">signed PDF certificates</span>
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Symmetric 2x2 Safeguards Grid */}
      <section
        id="architecture"
        className="scroll-mt-24 border-y border-zinc-800/80 bg-carbon-900/50 py-20"
      >
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <Reveal className="max-w-xl">
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-amber-400">
              How Orchestr Runs
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-[-0.025em] text-zinc-100">
              Four safeguards built into every event.
            </h2>
          </Reveal>

          <Reveal delay={60} className="mt-10">
            <div className="sym-grid rounded-2xl md:grid-cols-2">
              {SAFEGUARDS.map((item) => {
                const Icon = item.icon;
                return (
                  <SpotlightCard key={item.num} bare className="h-full p-6 sm:p-7">
                    <div className="flex items-center justify-between">
                      <span
                        className={`rounded-lg border border-zinc-800 bg-carbon-850 p-2 ${item.iconCls}`}
                      >
                        <Icon className="h-4 w-4" />
                      </span>
                      <span className="font-mono text-xs text-zinc-500">{item.num}</span>
                    </div>
                    <h3 className="mt-4 text-lg font-bold text-zinc-100">{item.title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-zinc-400">{item.desc}</p>
                  </SpotlightCard>
                );
              })}
            </div>
          </Reveal>
        </div>
      </section>

      {/* Symmetric 4x2 Real Chitkara Campus Venues Grid */}
      <section id="spaces" className="scroll-mt-24 mx-auto max-w-6xl px-5 py-20 sm:px-8">
        <Reveal className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-amber-400">
              Campus Directory
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-[-0.025em] text-zinc-100">
              Configured for real Chitkara venues.
            </h2>
          </div>
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-amber-400 hover:text-amber-300"
          >
            View full catalog <ArrowRight className="h-4 w-4" />
          </Link>
        </Reveal>

        <Reveal delay={60} className="mt-8">
          <div className="sym-grid rounded-2xl sm:grid-cols-2 lg:grid-cols-4">
            {CAMPUS_VENUES.map((v) => (
              <div
                key={v.name}
                className="flex h-full flex-col justify-between bg-carbon-900 p-5 transition-colors duration-200 hover:bg-carbon-850"
              >
                <div className="flex items-center justify-between">
                  <Building2 className="h-4 w-4 text-zinc-500" />
                  <span className="font-mono text-[11px] font-medium text-zinc-400 tabular-nums">
                    {v.capacity} seats
                  </span>
                </div>
                <div className="mt-4">
                  <p className="text-sm font-semibold text-zinc-100">{v.name}</p>
                  <p className="mt-0.5 text-xs text-zinc-500">{v.block}</p>
                </div>
              </div>
            ))}
          </div>
        </Reveal>
      </section>

      {/* Symmetric 5-Role Section */}
      <section id="roles" className="scroll-mt-24 mx-auto max-w-6xl px-5 pb-20 sm:px-8">
        <Reveal>
          <div className="overflow-hidden rounded-2xl border border-zinc-800 bg-carbon-900 shadow-card">
            <div className="flex flex-col justify-between gap-4 border-b border-zinc-800/80 p-6 sm:p-8 lg:flex-row lg:items-center">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-amber-400">
                  Role Access
                </p>
                <h2 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-zinc-100">
                  Five roles, one coordinated workspace.
                </h2>
                <p className="mt-1 text-sm text-zinc-400">
                  Built around how campus events actually run — from student clubs to the OSA Dean.
                </p>
              </div>
              <Link to="/login" className="btn btn-amber self-start px-5 py-2.5 lg:self-auto">
                Sign in to Workspace <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="grid gap-px bg-zinc-800/80 sm:grid-cols-2 lg:grid-cols-5">
              {ROLES.map((r) => (
                <div
                  key={r.role}
                  className="flex h-full flex-col bg-carbon-950/60 p-5 transition-colors duration-200 hover:bg-carbon-850"
                >
                  <span
                    className={`inline-flex w-fit items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium ring-1 ring-inset ${r.pill}`}
                  >
                    <span className={`h-1.5 w-1.5 rounded-full ${r.dot}`} />
                    {r.role}
                  </span>
                  <p className="mt-3 text-xs leading-relaxed text-zinc-400">{r.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </Reveal>
      </section>

      {/* Footer */}
      <footer className="border-t border-zinc-800/80 bg-carbon-900/50">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-5 py-6 text-xs text-zinc-500 sm:flex-row sm:px-8">
          <div className="flex items-center gap-2">
            <Logo size={20} />
            <span className="font-semibold text-zinc-300">Orchestr</span>
            <span>· Campus Venue &amp; Event Operations</span>
          </div>
          <p>© {new Date().getFullYear()} Orchestr</p>
        </div>
      </footer>
    </div>
  );
}
