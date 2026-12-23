/**
 * A guide's cover plate, framed the same way everywhere it appears (see
 * `.guide-cover` in app/learn/guides-shelf.css). Covers can be data URLs of
 * private course assets, so a plain <img> is the right tool; the plate is
 * decoration next to the guide's own title, hence the empty alt.
 */
export function GuideCover({
  src,
  className = "",
  eager = false,
}: {
  src?: string;
  className?: string;
  /** Load at once, for a cover near the top of the page. */
  eager?: boolean;
}) {
  if (!src) {
    return (
      <span className={`guide-cover guide-cover--empty ${className}`}>
        <span aria-hidden>*</span>
      </span>
    );
  }
  return (
    <span className={`guide-cover ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element -- data-URL SVG plate; next/image does not handle these */}
      <img
        src={src}
        alt=""
        width={1200}
        height={675}
        loading={eager ? "eager" : "lazy"}
        decoding="async"
      />
    </span>
  );
}
