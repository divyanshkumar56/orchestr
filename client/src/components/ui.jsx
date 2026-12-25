import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown, Loader2, X } from "lucide-react";

const STATUS_STYLES = {
  PENDING_INCHARGE: {
    label: "Awaiting In-Charge",
    cls: "bg-amber-500/10 text-amber-300 ring-amber-500/25",
  },
  PENDING_OSA_DEAN: {
    label: "Awaiting Dean",
    cls: "bg-indigo-500/10 text-indigo-300 ring-indigo-500/25",
  },
  APPROVED_OPEN: {
    label: "Approved · Open",
    cls: "bg-emerald-500/10 text-emerald-300 ring-emerald-500/25",
  },
  COMPLETED: {
    label: "Completed",
    cls: "bg-sky-500/10 text-sky-300 ring-sky-500/25",
  },
  REJECTED: {
    label: "Rejected",
    cls: "bg-rose-500/10 text-rose-300 ring-rose-500/25",
  },
  CANCELLED: {
    label: "Cancelled",
    cls: "bg-zinc-500/10 text-zinc-400 ring-zinc-500/20",
  },
  CONFIRMED: {
    label: "Confirmed",
    cls: "bg-zinc-100/10 text-zinc-200 ring-zinc-400/25",
  },
  WAITLISTED: {
    label: "Waitlisted",
    cls: "bg-amber-500/10 text-amber-300 ring-amber-500/25",
  },
  CHECKED_IN: {
    label: "Checked In",
    cls: "bg-emerald-500/10 text-emerald-300 ring-emerald-500/25",
  },
  NO_SHOW: {
    label: "No-Show",
    cls: "bg-rose-500/10 text-rose-300 ring-rose-500/25",
  },
};

export function StatusBadge({ status }) {
  const s = STATUS_STYLES[status] || {
    label: status,
    cls: "bg-zinc-500/10 text-zinc-300 ring-zinc-500/25",
  };
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-medium ring-1 ring-inset ${s.cls}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {s.label}
    </span>
  );
}

const PIPELINE_STEPS = ["Hold Placed", "In-Charge", "Dean Approval", "Completed"];
const REACHED_INDEX = {
  PENDING_INCHARGE: 0,
  PENDING_OSA_DEAN: 1,
  APPROVED_OPEN: 2,
  COMPLETED: 3,
};

export function StatusPipeline({ booking }) {
  const terminal = ["REJECTED", "CANCELLED"].includes(booking.status);
  let reached = REACHED_INDEX[booking.status] ?? 0;
  if (terminal) {
    reached = booking.deanApproval?.approvedAt
      ? 2
      : booking.inchargeApproval?.approvedAt
      ? 1
      : 0;
  }

  return (
    <div className="flex items-center" aria-label={`Approval pipeline: ${booking.status}`}>
      {PIPELINE_STEPS.map((label, i) => {
        const done = i <= reached;
        const failed = terminal && i === reached + 1;
        const waiting = !terminal && i === reached + 1 && reached < 2;
        return (
          <div key={label} className="flex flex-1 items-center last:flex-none">
            <div className="flex flex-col items-center gap-1.5">
              <span
                className={`flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-semibold transition-all ${
                  failed
                    ? "bg-rose-500/15 text-rose-300 ring-1 ring-rose-500/40"
                    : done
                    ? "bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/40"
                    : waiting
                    ? "bg-amber-500/15 text-amber-300 ring-1 ring-amber-400/40"
                    : "bg-carbon-800 text-zinc-500 ring-1 ring-zinc-800"
                }`}
              >
                {failed ? <X className="h-3 w-3" /> : done ? <Check className="h-3 w-3" /> : i + 1}
              </span>
              <span
                className={`whitespace-nowrap text-[11px] font-medium ${
                  failed
                    ? "text-rose-300"
                    : done
                    ? "text-zinc-200"
                    : waiting
                    ? "text-amber-300"
                    : "text-zinc-500"
                }`}
              >
                {failed ? booking.status.toLowerCase() : label}
              </span>
            </div>
            {i < PIPELINE_STEPS.length - 1 && (
              <span
                className={`mx-2 mb-5 h-px flex-1 ${
                  i < reached ? "bg-emerald-500/45" : "bg-zinc-800"
                }`}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}

export function SeatBar({ confirmed = 0, total = 0, waitlisted = 0 }) {
  const pct = total ? Math.min(100, Math.round((confirmed / total) * 100)) : 0;
  const full = confirmed >= total && total > 0;
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between text-xs">
        <span className="text-zinc-400">
          <span className="font-semibold text-zinc-100 tabular-nums">{confirmed}</span> / {total} seats
        </span>
        <span className={full ? "font-medium text-amber-300" : "text-zinc-500"}>
          {full ? `Full${waitlisted ? ` · ${waitlisted} waitlisted` : ""}` : `${total - confirmed} left`}
        </span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-zinc-800">
        <div
          className={`animate-bar-fill h-full rounded-full transition-all duration-500 ${
            full ? "bg-amber-400" : "bg-emerald-400"
          }`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

export function PageHeader({ eyebrow, title, subtitle, actions }) {
  return (
    <header className="mb-7 flex flex-col gap-4 border-b border-zinc-800/80 pb-6 sm:flex-row sm:items-end sm:justify-between">
      <div className="animate-fade-up">
        {eyebrow && (
          <p className="mb-1.5 font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-zinc-500">
            {eyebrow}
          </p>
        )}
        <h1 className="text-2xl font-bold tracking-[-0.025em] text-zinc-100 sm:text-3xl">
          {title}
        </h1>
        {subtitle && <p className="mt-1.5 max-w-2xl text-sm text-zinc-400">{subtitle}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>}
    </header>
  );
}

const STAT_TONES = {
  teal: {
    icon: "bg-emerald-500/10 text-emerald-300 ring-1 ring-emerald-500/25",
    spotlight: "rgba(16, 185, 129, 0.11)",
    line: "via-emerald-400/55",
  },
  emerald: {
    icon: "bg-emerald-500/10 text-emerald-300 ring-1 ring-emerald-500/25",
    spotlight: "rgba(16, 185, 129, 0.11)",
    line: "via-emerald-400/55",
  },
  amber: {
    icon: "bg-amber-500/10 text-amber-300 ring-1 ring-amber-500/25",
    spotlight: "rgba(245, 158, 11, 0.11)",
    line: "via-amber-400/55",
  },
  sky: {
    icon: "bg-sky-500/10 text-sky-300 ring-1 ring-sky-500/25",
    spotlight: "rgba(14, 165, 233, 0.11)",
    line: "via-sky-400/55",
  },
  violet: {
    icon: "bg-indigo-500/10 text-indigo-300 ring-1 ring-indigo-500/25",
    spotlight: "rgba(99, 102, 241, 0.12)",
    line: "via-indigo-400/55",
  },
  rose: {
    icon: "bg-rose-500/10 text-rose-300 ring-1 ring-rose-500/25",
    spotlight: "rgba(244, 63, 94, 0.11)",
    line: "via-rose-400/55",
  },
};

const BADGE_TONES = {
  emerald: "bg-emerald-500/10 text-emerald-300 ring-emerald-500/25",
  amber: "bg-amber-500/10 text-amber-300 ring-amber-500/25",
  sky: "bg-sky-500/10 text-sky-300 ring-sky-500/25",
  indigo: "bg-indigo-500/10 text-indigo-300 ring-indigo-500/25",
  rose: "bg-rose-500/10 text-rose-300 ring-rose-500/25",
  zinc: "bg-zinc-500/10 text-zinc-400 ring-zinc-500/25",
};

export function StatCard({
  icon: Icon,
  label,
  value,
  hint,
  badge,
  tone = "amber",
  delay = 0,
  connected = false,
}) {
  const cardRef = useRef(null);
  const [spot, setSpot] = useState({ x: 0, y: 0, active: false });
  const t = STAT_TONES[tone] || STAT_TONES.amber;

  function handleMove(e) {
    const rect = cardRef.current?.getBoundingClientRect();
    if (!rect) return;
    setSpot({ x: e.clientX - rect.left, y: e.clientY - rect.top, active: true });
  }

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMove}
      onMouseLeave={() => setSpot((s) => ({ ...s, active: false }))}
      className={`group relative overflow-hidden animate-fade-up p-5 transition-colors duration-200 ${
        connected ? "bg-carbon-900 hover:bg-carbon-850" : "glass glass-hover"
      }`}
      style={{ animationDelay: `${delay}ms` }}
    >
      {/* Subtle top edge highlight */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent ${t.line} to-transparent opacity-35 transition-opacity duration-300 group-hover:opacity-100`}
      />
      {/* Cursor-tracking spotlight sheen */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-px transition-opacity duration-300"
        style={{
          opacity: spot.active ? 1 : 0,
          background: `radial-gradient(220px circle at ${spot.x}px ${spot.y}px, ${t.spotlight}, transparent 72%)`,
        }}
      />

      <div className="relative z-10 flex items-start justify-between">
        <p className="text-xs font-medium text-zinc-400">{label}</p>
        {Icon && (
          <span
            className={`rounded-lg p-2 transition-transform duration-200 group-hover:scale-105 ${t.icon}`}
          >
            <Icon className="h-4 w-4" />
          </span>
        )}
      </div>

      <div className="relative z-10 mt-3 flex items-baseline gap-2.5">
        <p className="font-display text-3xl font-bold tracking-tight text-zinc-100 tabular-nums">
          {value}
        </p>
        {badge && (
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-medium ring-1 ring-inset ${
              BADGE_TONES[badge.tone] || BADGE_TONES.zinc
            }`}
          >
            <span className="h-1 w-1 rounded-full bg-current" />
            {badge.label}
          </span>
        )}
      </div>

      {hint && <p className="relative z-10 mt-1 text-xs text-zinc-500">{hint}</p>}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, message, action }) {
  return (
    <div className="glass flex flex-col items-center justify-center px-6 py-14 text-center">
      {Icon && (
        <span className="mb-4 rounded-xl border border-zinc-800 bg-carbon-850 p-3.5 text-zinc-400">
          <Icon className="h-5 w-5" />
        </span>
      )}
      <h3 className="text-base font-semibold text-zinc-100">{title}</h3>
      {message && <p className="mt-1 max-w-md text-sm text-zinc-400">{message}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function LoadingGrid({ count = 3, className = "h-44" }) {
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className={`skeleton ${className}`} />
      ))}
    </div>
  );
}

export function Spinner({ className = "h-4 w-4" }) {
  return <Loader2 className={`animate-spin ${className}`} />;
}

export function ConfirmButton({
  onConfirm,
  children,
  confirmLabel = "Click to confirm",
  className = "btn btn-danger btn-sm",
  armedRingClass = "ring-rose-400/60",
  disabled,
  id,
}) {
  const [armed, setArmed] = useState(false);
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);

  function handleClick() {
    if (armed) {
      clearTimeout(timer.current);
      setArmed(false);
      onConfirm();
      return;
    }
    setArmed(true);
    timer.current = setTimeout(() => setArmed(false), 3000);
  }

  return (
    <button
      id={id}
      type="button"
      disabled={disabled}
      onClick={handleClick}
      className={`${className} ${armed ? `ring-2 ${armedRingClass}` : ""}`}
    >
      {armed ? confirmLabel : children}
    </button>
  );
}

export function Select({
  id,
  value,
  onChange,
  options = [],
  placeholder = "Select an option...",
  disabled = false,
  className = "",
}) {
  const [open, setOpen] = useState(false);
  const [menuStyle, setMenuStyle] = useState(null);
  const triggerRef = useRef(null);
  const menuRef = useRef(null);

  const selected = options.find((opt) => String(opt.value) === String(value));

  function updatePosition() {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUpward = spaceBelow < 240 && rect.top > spaceBelow;
    setMenuStyle({
      position: "fixed",
      left: rect.left,
      width: rect.width,
      ...(openUpward
        ? { bottom: window.innerHeight - rect.top + 6 }
        : { top: rect.bottom + 6 }),
    });
  }

  useEffect(() => {
    if (!open) return undefined;
    updatePosition();

    const onKey = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    const onPointerDown = (e) => {
      if (
        triggerRef.current?.contains(e.target) ||
        menuRef.current?.contains(e.target)
      ) {
        return;
      }
      setOpen(false);
    };
    const onViewportChange = () => updatePosition();

    window.addEventListener("keydown", onKey);
    window.addEventListener("mousedown", onPointerDown);
    window.addEventListener("resize", onViewportChange);
    window.addEventListener("scroll", onViewportChange, true);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("resize", onViewportChange);
      window.removeEventListener("scroll", onViewportChange, true);
    };
  }, [open]);

  const SelectedIcon = selected?.icon;

  return (
    <div className={`relative ${className}`}>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => {
          if (!disabled) setOpen((prev) => !prev);
        }}
        className={`input flex items-center justify-between gap-2 text-left transition ${
          open ? "border-zinc-500 ring-2 ring-white/[0.06]" : ""
        } ${disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer"}`}
      >
        <span className="flex min-w-0 items-center gap-2 truncate">
          {SelectedIcon && (
            <SelectedIcon className="h-4 w-4 shrink-0 text-amber-400" />
          )}
          <span
            className={`truncate ${
              selected ? "font-medium text-zinc-100" : "text-zinc-500"
            }`}
          >
            {selected ? selected.label : placeholder}
          </span>
        </span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-zinc-400 transition-transform duration-150 ${
            open ? "rotate-180 text-zinc-100" : ""
          }`}
        />
      </button>

      {open &&
        menuStyle &&
        createPortal(
          <div
            ref={menuRef}
            role="listbox"
            style={menuStyle}
            className="z-[70] max-h-64 overflow-y-auto rounded-xl border border-zinc-800 bg-carbon-850 p-1.5 shadow-popover animate-fade-up"
          >
            {options.length === 0 ? (
              <p className="px-3 py-2 text-xs text-zinc-500">No options available</p>
            ) : (
              options.map((opt) => {
                const isSelected = String(opt.value) === String(value);
                const OptIcon = opt.icon;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => {
                      onChange(opt.value);
                      setOpen(false);
                    }}
                    className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left transition ${
                      isSelected
                        ? "bg-zinc-800 text-zinc-100"
                        : "text-zinc-300 hover:bg-zinc-800/60 hover:text-zinc-100"
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      {OptIcon && (
                        <OptIcon
                          className={`h-4 w-4 shrink-0 ${
                            isSelected ? "text-amber-400" : "text-zinc-500"
                          }`}
                        />
                      )}
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium leading-tight">
                          {opt.label}
                        </p>
                        {opt.sublabel && (
                          <p className="mt-0.5 truncate text-[11px] text-zinc-400">
                            {opt.sublabel}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      {opt.badge && (
                        <span className="rounded-md border border-zinc-700/80 bg-carbon-900 px-1.5 py-0.5 font-mono text-[10.5px] font-medium text-zinc-300">
                          {opt.badge}
                        </span>
                      )}
                      <span className="flex h-4 w-4 items-center justify-center">
                        {isSelected && <Check className="h-4 w-4 text-amber-400" />}
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>,
          document.body
        )}
    </div>
  );
}

export function Modal({ open, onClose, title, children, footer, wide }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === "Escape" && onClose();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!open) return null;
  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
    >
      <div
        className="animate-backdrop-in absolute inset-0 bg-black/75 backdrop-blur-[2px]"
        onClick={onClose}
      />
      <div
        className={`relative w-full animate-modal-in rounded-2xl border border-zinc-800 bg-carbon-900 shadow-popover ${
          wide ? "max-w-3xl" : "max-w-lg"
        }`}
      >
        <div className="flex items-center justify-between border-b border-zinc-800 px-6 py-4">
          <h2 className="text-base font-semibold text-zinc-100">{title}</h2>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
            aria-label="Close dialog"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="max-h-[70vh] overflow-y-auto px-6 py-5">{children}</div>
        {footer && (
          <div className="flex justify-end gap-2 rounded-b-2xl border-t border-zinc-800 bg-carbon-950/60 px-6 py-3.5">
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}
