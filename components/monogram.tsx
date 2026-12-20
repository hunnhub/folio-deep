/**
 * The "d" monogram from the site icon, as an inline SVG so it inherits the
 * theme via CSS variables (the tile flips between ink and paper, the dot keeps
 * the accent). Reused in the header and footer. Size it with `className`.
 */
export function Monogram({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      className={className}
      fill="none"
      aria-hidden="true"
      role="presentation"
    >
      <rect width="64" height="64" rx="14" fill="var(--ink)" />
      <rect x="36.5" y="13" width="6.6" height="39" rx="3.3" fill="var(--paper)" />
      <circle cx="26" cy="40" r="12" stroke="var(--paper)" strokeWidth="6.6" />
      <circle cx="49" cy="50" r="3.2" fill="var(--accent)" />
    </svg>
  );
}
