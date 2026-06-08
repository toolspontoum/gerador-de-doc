export function AppIcon({ className = "h-12 w-12" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden
    >
      <rect x="4" y="4" width="40" height="40" rx="10" fill="#E8F2F8" />
      <rect x="14" y="12" width="20" height="26" rx="2" fill="white" stroke="#1E5A8A" strokeWidth="2" />
      <path d="M18 18H30" stroke="#1E5A8A" strokeWidth="2" strokeLinecap="round" />
      <path d="M18 24H30" stroke="#2D7AB8" strokeWidth="2" strokeLinecap="round" />
      <path d="M18 30H26" stroke="#2D7AB8" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
