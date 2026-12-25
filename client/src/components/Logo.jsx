export default function Logo({ size = 32 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <rect width="64" height="64" rx="15" fill="#141418" stroke="#2A2A32" strokeWidth="2" />
      <circle cx="32" cy="33" r="14.5" fill="none" stroke="#F4F4F5" strokeWidth="5" />
      <path d="M32 18.5 L44.5 9.5" stroke="#F59E0B" strokeWidth="4.5" strokeLinecap="round" />
      <circle cx="32" cy="33" r="4.5" fill="#F59E0B" />
    </svg>
  );
}
