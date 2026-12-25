import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  BadgeCheck,
  Building2,
  CalendarCheck,
  CalendarPlus,
  LayoutDashboard,
  LogOut,
  ShieldCheck,
  Ticket,
  TrendingUp,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { ROLE_LABELS } from "../utils/format";
import Logo from "./Logo";

const OVERVIEW = { to: "/", label: "Overview", icon: LayoutDashboard, end: true };
const CATALOG = { to: "/catalog", label: "Venue Catalog", icon: Building2 };

export const NAV_BY_ROLE = {
  student: [
    OVERVIEW,
    { to: "/events", label: "Browse Events", icon: CalendarCheck },
    { to: "/tickets", label: "My Tickets", icon: Ticket },
  ],
  organizer: [
    OVERVIEW,
    { to: "/book", label: "Book a Venue", icon: CalendarPlus },
    { to: "/my-events", label: "My Events", icon: CalendarCheck },
    CATALOG,
  ],
  incharge: [OVERVIEW, { to: "/approvals", label: "Approval Queue", icon: ShieldCheck }, CATALOG],
  osa_dean: [
    OVERVIEW,
    { to: "/approvals", label: "Final Approvals", icon: BadgeCheck },
    { to: "/analytics", label: "Analytics", icon: TrendingUp },
    CATALOG,
  ],
  admin: [
    OVERVIEW,
    { to: "/catalog", label: "Manage Catalog", icon: Building2 },
    { to: "/approvals", label: "Approvals", icon: ShieldCheck },
    { to: "/analytics", label: "Analytics", icon: TrendingUp },
  ],
};

// Distinct living identity per role — crisp solid colors, zero neon gradients
export const ROLE_THEME = {
  student: {
    avatar: "bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/30",
    pill: "bg-emerald-500/10 text-emerald-300 ring-emerald-500/25",
    dot: "bg-emerald-400",
    iconActive: "text-emerald-400",
  },
  organizer: {
    avatar: "bg-amber-500/15 text-amber-300 ring-1 ring-amber-500/30",
    pill: "bg-amber-500/10 text-amber-300 ring-amber-500/25",
    dot: "bg-amber-400",
    iconActive: "text-amber-400",
  },
  incharge: {
    avatar: "bg-sky-500/15 text-sky-300 ring-1 ring-sky-500/30",
    pill: "bg-sky-500/10 text-sky-300 ring-sky-500/25",
    dot: "bg-sky-400",
    iconActive: "text-sky-400",
  },
  osa_dean: {
    avatar: "bg-indigo-500/15 text-indigo-300 ring-1 ring-indigo-500/30",
    pill: "bg-indigo-500/10 text-indigo-300 ring-indigo-500/25",
    dot: "bg-indigo-400",
    iconActive: "text-indigo-400",
  },
  admin: {
    avatar: "bg-rose-500/15 text-rose-300 ring-1 ring-rose-500/30",
    pill: "bg-rose-500/10 text-rose-300 ring-rose-500/25",
    dot: "bg-rose-400",
    iconActive: "text-rose-400",
  },
};

function initials(name = "") {
  return name
    .replace(/^(Dr\.|Prof\.)\s+/i, "")
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

function NavItem({ item, compact, theme }) {
  const Icon = item.icon;
  return (
    <NavLink
      to={item.to}
      end={item.end}
      className={({ isActive }) =>
        `group relative flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition-colors duration-150 ${
          compact ? "shrink-0" : ""
        } ${
          isActive
            ? "bg-carbon-800 font-semibold text-zinc-100"
            : "font-medium text-zinc-400 hover:bg-carbon-850 hover:text-zinc-200"
        }`
      }
    >
      {({ isActive }) => (
        <>
          {isActive && !compact && (
            <span
              className={`absolute left-0 top-1/2 h-4 w-[2px] -translate-y-1/2 rounded-full ${theme.dot}`}
            />
          )}
          <Icon
            className={`h-4 w-4 transition-colors ${
              isActive ? theme.iconActive : "text-zinc-500 group-hover:text-zinc-300"
            }`}
          />
          <span className="flex-1">{item.label}</span>
        </>
      )}
    </NavLink>
  );
}

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const nav = NAV_BY_ROLE[user.role] || [OVERVIEW];
  const theme = ROLE_THEME[user.role] || ROLE_THEME.student;

  function handleLogout() {
    logout();
    navigate("/", { replace: true });
  }

  return (
    <div className="min-h-screen bg-carbon-950 lg:pl-60">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-zinc-800/90 bg-carbon-900 lg:flex">
        <div className="flex items-center justify-between border-b border-zinc-800/80 px-4 py-4">
          <div className="flex items-center gap-2.5">
            <Logo size={30} />
            <div className="min-w-0">
              <p className="font-display text-base font-bold leading-none tracking-tight text-zinc-100">
                Orchestr
              </p>
              <p className="mt-0.5 truncate text-[11px] text-zinc-500">Chitkara Campus</p>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between px-4 pb-2 pt-5">
          <p className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-zinc-500">
            Workspace
          </p>
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium ring-1 ring-inset ${theme.pill}`}
          >
            <span className={`h-1 w-1 rounded-full ${theme.dot}`} />
            {ROLE_LABELS[user.role]}
          </span>
        </div>

        <nav className="flex flex-1 flex-col gap-0.5 px-2.5" aria-label="Primary">
          {nav.map((item) => (
            <NavItem key={item.to + item.label} item={item} theme={theme} />
          ))}
        </nav>

        <div className="border-t border-zinc-800/80 p-3">
          <div className="flex items-center gap-2.5 rounded-xl border border-zinc-800/80 bg-carbon-950/70 p-2.5">
            <span
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg font-display text-xs font-bold ${theme.avatar}`}
            >
              {initials(user.name)}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-zinc-100">{user.name}</p>
              <p className="truncate text-xs text-zinc-500">
                {user.department || ROLE_LABELS[user.role]}
              </p>
            </div>
          </div>
          <button
            id="logout-button"
            onClick={handleLogout}
            className="btn btn-ghost btn-sm mt-2.5 w-full"
          >
            <LogOut className="h-3.5 w-3.5" /> Sign out
          </button>
        </div>
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-30 border-b border-zinc-800 bg-carbon-900/95 backdrop-blur lg:hidden">
        <div className="flex items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2.5">
            <Logo size={28} />
            <span className="font-display font-bold tracking-tight text-zinc-100">Orchestr</span>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium ring-1 ring-inset ${theme.pill}`}
            >
              {ROLE_LABELS[user.role]}
            </span>
          </div>
          <button onClick={handleLogout} className="btn btn-ghost btn-sm" aria-label="Sign out">
            <LogOut className="h-3.5 w-3.5" />
          </button>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3 pb-2" aria-label="Primary mobile">
          {nav.map((item) => (
            <NavItem key={item.to + item.label} item={item} compact theme={theme} />
          ))}
        </nav>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-7 sm:px-6 lg:px-10 lg:py-9">
        <div key={location.pathname} className="animate-page-enter">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
