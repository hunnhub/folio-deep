/**
 * The flag of Germany at its official 3:5 proportions, in the federal
 * colours: black, red #DD0000, and gold #FFCE00. Drawn as SVG rather than the
 * flag emoji, which Windows renders as the letters "DE".
 *
 * Size it with a width class; the aspect ratio is fixed. A hairline ring
 * keeps the black stripe from dissolving into the dark theme. Decorative by
 * default; pass `title` when the flag stands in for the word "Germany".
 */
export function GermanFlag({
  className = "w-5",
  title,
}: {
  className?: string;
  title?: string;
}) {
  return (
    <svg
      viewBox="0 0 5 3"
      shapeRendering="crispEdges"
      className={`inline-block aspect-[5/3] h-auto shrink-0 rounded-[2px] ring-1 ring-ink/15 ${className}`}
      {...(title
        ? { role: "img", "aria-label": title }
        : { "aria-hidden": true })}
    >
      {title && <title>{title}</title>}
      <rect width="5" height="1" fill="#000000" />
      <rect y="1" width="5" height="1" fill="#DD0000" />
      <rect y="2" width="5" height="1" fill="#FFCE00" />
    </svg>
  );
}
