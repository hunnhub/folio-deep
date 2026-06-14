/**
 * Renders a JSON-LD structured-data block. The content is our own and built
 * server-side, so serialising it into a script tag is safe; we escape "<" to
 * keep it from terminating the script element early.
 */
export function JsonLd({ data }: { data: object }) {
  const json = JSON.stringify(data).replace(/</g, "\\u003c");
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: json }}
    />
  );
}
