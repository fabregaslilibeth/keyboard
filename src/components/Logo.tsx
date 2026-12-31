import { BRAND } from "@/content/keyboards";

/** The Kapp logo: a red keycap for the K. The other letters take the text color around it. */
export function Logo({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 72" role="img" aria-label={BRAND} className={className}>
      <rect x="2" y="3" width="60" height="59" rx="15" fill="#B23A22" />
      <rect x="8" y="3" width="48" height="46" rx="12" fill="#EE5B3C" />
      <path d="M23.5 14.5v23M41 14.5 25.5 27.5 41.5 37.5" fill="none" stroke="#FFF6EC" strokeWidth="7.5" strokeLinecap="round" strokeLinejoin="round" />
      <g fill="none" stroke="currentColor" strokeWidth="9.5" strokeLinecap="round">
        <circle cx="90" cy="34" r="14.25" />
        <path d="M104.25 19.75v28.5" />
        <circle cx="135.5" cy="34" r="14.25" />
        <path d="M121.25 19.75v45" />
        <circle cx="181" cy="34" r="14.25" />
        <path d="M166.75 19.75v45" />
      </g>
    </svg>
  );
}
