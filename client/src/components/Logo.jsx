export default function Logo({ size = 32 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <rect width="64" height="64" rx="14" fill="#F4F4F5" />
      <circle cx="27" cy="32" r="13.5" fill="none" stroke="#09090B" strokeWidth="8.5" />
      <circle cx="49" cy="43" r="5" fill="#F59E0B" />
    </svg>
  );
}

const WORDMARK_SIZES = {
  sm: "text-sm",
  md: "text-base",
  lg: "text-[1.2rem]",
  xl: "text-[1.35rem]",
};

export function Wordmark({ size = "lg", className = "" }) {
  return (
    <span
      className={`inline-block select-none font-display font-extrabold leading-none tracking-[-0.045em] text-zinc-100 ${
        WORDMARK_SIZES[size] || WORDMARK_SIZES.lg
      } ${className}`}
    >
      Orchestr<span className="text-amber-400">.</span>
    </span>
  );
}
