import { ImageResponse } from "next/og";
import { guides, site } from "@/lib/site";

export const alt = `${guides.name}: ${guides.tagline}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const PAPER = "#fbf8f1";
const INK = "#211e1a";
const MUTED = "#6e675b";
const FAINT = "#9a9081";
const ACCENT = "#9c3b27";
const LINE = "#e2d9c5";

export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          background: PAPER,
          color: INK,
          padding: "80px",
          position: "relative",
          fontFamily: "sans-serif",
        }}
      >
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

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 18,
            marginBottom: 36,
          }}
        >
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: 12,
              border: `3px solid ${INK}`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 36,
            }}
          >
            d
          </div>
          <div
            style={{
              display: "flex",
              fontSize: 40,
              fontWeight: 600,
              letterSpacing: -0.5,
            }}
          >
            <span>Deepak&nbsp;</span>
            <span style={{ color: ACCENT }}>Guides</span>
          </div>
        </div>

        <div
          style={{
            display: "flex",
            fontSize: 60,
            lineHeight: 1.08,
            letterSpacing: -1.5,
            fontWeight: 600,
            maxWidth: 940,
          }}
        >
          {guides.tagline}
        </div>

        <div
          style={{
            display: "flex",
            marginTop: 28,
            fontSize: 28,
            lineHeight: 1.4,
            color: MUTED,
            maxWidth: 880,
          }}
        >
          Free, structured guides with ordered lessons, exercises, and spaced
          review. By {site.author.name}.
        </div>

        <div
          style={{
            display: "flex",
            position: "absolute",
            bottom: 80,
            left: 80,
            right: 80,
            justifyContent: "space-between",
            borderTop: `1px solid ${LINE}`,
            paddingTop: 28,
            fontSize: 24,
            color: FAINT,
          }}
        >
          <div style={{ display: "flex" }}>
            First principles · Plain language · Saved on your device
          </div>
          <div style={{ display: "flex" }}>
            {site.url.replace(/^https?:\/\//, "")}
            {guides.path}
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}
