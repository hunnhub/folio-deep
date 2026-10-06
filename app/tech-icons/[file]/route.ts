import { techIconFiles } from "@/lib/tech-icons";

/**
 * Self-hosted copies of the tech-stack logos (see lib/tech-icons.ts). Each
 * one is fetched from its upstream CDN while the site builds and then served
 * as a static file, so readers' browsers never contact the CDN.
 */

export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return Object.keys(techIconFiles()).map((file) => ({ file }));
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ file: string }> }
) {
  const { file } = await params;
  const upstream = techIconFiles()[file];
  if (!upstream) return new Response(null, { status: 404 });

  // Wikimedia refuses requests without a descriptive User-Agent.
  const response = await fetch(upstream, {
    headers: {
      "User-Agent": "devdeepakkumar-site-build/1.0 (+https://devdeepakfolio.vercel.app)",
    },
  });
  if (!response.ok) {
    // The badge falls back to its initials when the image does not load.
    return new Response(null, { status: 404 });
  }

  return new Response(await response.arrayBuffer(), {
    headers: {
      "Content-Type": "image/svg+xml",
      "Cache-Control": "public, max-age=604800, stale-while-revalidate=86400",
      // Served from our origin, so an SVG must never be able to run script.
      "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
