import { ImageResponse } from "next/og";
import { getAllSlugs, getPostBySlug } from "@/lib/posts";
import { formatDate } from "@/lib/format";
import { site } from "@/lib/site";

export const alt = `An essay by ${site.author.name}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export function generateStaticParams() {
  return getAllSlugs().map((slug) => ({ slug }));
}

const PAPER = "#fbf8f1";
const INK = "#211e1a";
const MUTED = "#6e675b";
const FAINT = "#9a9081";
const ACCENT = "#9c3b27";
const LINE = "#e2d9c5";

export default async function Image({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = getPostBySlug(slug);
  const title = post?.title ?? site.name;
  const description = post?.description ?? site.tagline;
  const dateLabel = post ? formatDate(post.date) : "";
  const readLabel = post ? `${post.readingTime} min read` : "";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          background: PAPER,
          color: INK,
          padding: "70px 80px",
          position: "relative",
          fontFamily: "sans-serif",
        }}
      >
        {/* Accent rule along the top edge */}
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            height: 8,
            background: ACCENT,
          }}
        />

        {/* Kicker */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 16,
            fontSize: 22,
            letterSpacing: 4,
            textTransform: "uppercase",
            color: MUTED,
          }}
        >
          <div
            style={{
              width: 26,
              height: 26,
              borderRadius: 6,
              border: `2px solid ${ACCENT}`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: ACCENT,
              fontSize: 18,
            }}
          >
            d
          </div>
          <div style={{ display: "flex" }}>{site.author.name} · Writing</div>
        </div>

        <div style={{ flex: 1 }} />

        {/* Title */}
        <div
          style={{
            display: "flex",
            fontSize: title.length > 60 ? 58 : 72,
            lineHeight: 1.06,
            letterSpacing: -1.5,
            fontWeight: 600,
            maxWidth: 1000,
          }}
        >
          {title}
        </div>

        {/* Description */}
        <div
          style={{
            display: "flex",
            marginTop: 28,
            fontSize: 28,
            lineHeight: 1.4,
            color: MUTED,
            maxWidth: 940,
          }}
        >
          {description.length > 140
            ? `${description.slice(0, 137).trimEnd()}…`
            : description}
        </div>

        <div style={{ flex: 1 }} />

        {/* Footer meta */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: `1px solid ${LINE}`,
            paddingTop: 28,
            fontSize: 24,
            color: FAINT,
          }}
        >
          <div style={{ display: "flex", gap: 20 }}>
            {dateLabel && <div style={{ display: "flex" }}>{dateLabel}</div>}
            {readLabel && (
              <div style={{ display: "flex", color: ACCENT }}>{readLabel}</div>
            )}
          </div>
          <div style={{ display: "flex" }}>
            {site.url.replace(/^https?:\/\//, "")}
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}
