import fs from "node:fs";
import path from "node:path";
import { ImageResponse } from "next/og";
import { site } from "../site";
import type { Locale } from "../i18n/config";
import { getDictionary } from "../i18n/dictionary";
import { getProfile } from "../i18n/profile";

/** The social card for the portfolio's home and pages, in either language. */

export const portfolioCardSize = { width: 1200, height: 630 };

const PAPER = "#fbf8f1";
const INK = "#211e1a";
const MUTED = "#6e675b";
const FAINT = "#9a9081";
const ACCENT = "#9c3b27";
const LINE = "#e2d9c5";

export function portfolioCardAlt(locale: Locale) {
  return `${site.name}, ${getDictionary(locale).meta.tagline}`;
}

/** The German flag in the federal colours, as flex stripes Satori can draw. */
function Flag({ width }: { width: number }) {
  const stripe = (background: string) => (
    <div style={{ display: "flex", flex: 1, background }} />
  );
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        width,
        height: (width * 3) / 5,
        borderRadius: 3,
        overflow: "hidden",
        boxShadow: `0 0 0 1px ${LINE}`,
      }}
    >
      {stripe("#000000")}
      {stripe("#DD0000")}
      {stripe("#FFCE00")}
    </div>
  );
}

/**
 * Read from disk at build time; nothing is fetched. Each path is written out
 * in full at its call site so the build's file tracer can see exactly which
 * file is meant.
 */
function read(file: string): Buffer | null {
  try {
    return fs.readFileSync(file);
  } catch {
    return null;
  }
}

/** Static instances of the site's typeface (lib/og/fonts). */
function fonts() {
  const bold = read(
    path.join(process.cwd(), "lib", "og", "fonts", "MonaSans-SemiBold.ttf")
  );
  const text = read(
    path.join(process.cwd(), "lib", "og", "fonts", "MonaSans-Medium.ttf")
  );
  return [
    ...(bold
      ? [{ name: "Mona", data: bold, weight: 600 as const, style: "normal" as const }]
      : []),
    ...(text
      ? [{ name: "Mona", data: text, weight: 500 as const, style: "normal" as const }]
      : []),
  ];
}

export function renderPortfolioCard(locale: Locale) {
  const t = getDictionary(locale).meta;
  const profile = getProfile(locale);
  const [degree] = profile.education;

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
          // Extra room at the bottom keeps a three-line tagline clear of the
          // footer row, which is pinned 80px from the edge.
          padding: "60px 80px 150px",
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
            {site.name}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            fontSize: 54,
            lineHeight: 1.08,
            letterSpacing: -1.5,
            fontWeight: 600,
            maxWidth: 980,
          }}
        >
          {t.tagline}
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 16,
            marginTop: 30,
            fontSize: 28,
            lineHeight: 1.4,
            color: MUTED,
          }}
        >
          <Flag width={40} />
          <div style={{ display: "flex" }}>
            {profile.role} · {profile.focus} · {profile.location}
          </div>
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
            {degree
              ? `${degree.degree} · ${degree.school}`
              : "React · Next.js · Node · LangChain · AWS"}
          </div>
          <div style={{ display: "flex" }}>
            {site.url.replace(/^https?:\/\//, "")}
          </div>
        </div>
      </div>
    ),
    { ...portfolioCardSize, fonts: fonts() }
  );
}
