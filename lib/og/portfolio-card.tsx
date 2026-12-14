import fs from "node:fs";
import path from "node:path";
import { ImageResponse } from "next/og";
import { site } from "../site";
import type { Locale } from "../i18n/config";
import { getDictionary } from "../i18n/dictionary";
import { getProfile } from "../i18n/profile";

/**
 * The social cards, drawn like the home page: Siegen at blue hour. The pages
 * share one with Deepak in front of the town; an essay gets the same town
 * with its title in the sky.
 */

export const portfolioCardSize = { width: 1200, height: 630 };

const INK = "#f9f4ed";
const MUTED = "#c6cfda";

export function portfolioCardAlt(locale: Locale) {
  return `${site.name}, ${getDictionary(locale).meta.tagline}`;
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

const jpeg = (file: Buffer | null) =>
  file ? `data:image/jpeg;base64,${file.toString("base64")}` : null;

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

function Scene({ picture, children }: { picture: string | null; children: React.ReactNode }) {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        position: "relative",
        background: "#0a1b30",
        color: INK,
        fontFamily: "Mona, sans-serif",
        fontWeight: 500,
      }}
    >
      {picture && (
        // eslint-disable-next-line @next/next/no-img-element -- Satori draws plain <img>
        <img
          src={picture}
          alt=""
          width={1200}
          height={630}
          style={{ position: "absolute", left: 0, top: 0 }}
        />
      )}
      {children}
    </div>
  );
}

export function renderPortfolioCard(locale: Locale) {
  const profile = getProfile(locale);
  const [first, ...rest] = site.name.split(" ");
  const picture = jpeg(
    read(path.join(process.cwd(), "public", "siegen", "share-card.jpg"))
  );

  return new ImageResponse(
    (
      <Scene picture={picture}>
        <div
          style={{
            position: "absolute",
            left: 540,
            top: 74,
            display: "flex",
            flexDirection: "column",
          }}
        >
          {[first, rest.join(" ")].map((line) => (
            <div
              key={line}
              style={{
                display: "flex",
                fontSize: 98,
                fontWeight: 600,
                lineHeight: 0.98,
                letterSpacing: -4,
                whiteSpace: "nowrap",
              }}
            >
              {line}
            </div>
          ))}
          <div style={{ display: "flex", marginTop: 24, fontSize: 30, color: MUTED }}>
            {`${profile.role} in ${profile.location}`}
          </div>
        </div>
      </Scene>
    ),
    { ...portfolioCardSize, fonts: fonts() }
  );
}

/** One essay: its title in the sky over the town, the facts under it. */
export function renderEssayCard({ title, meta }: { title: string; meta: string }) {
  const picture = jpeg(
    read(path.join(process.cwd(), "public", "siegen", "share-town.jpg"))
  );

  return new ImageResponse(
    (
      <Scene picture={picture}>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            padding: "62px 68px",
            width: "100%",
          }}
        >
          <div
            style={{
              display: "flex",
              maxWidth: 1040,
              fontSize: title.length > 48 ? 68 : 82,
              fontWeight: 600,
              lineHeight: 1.04,
              letterSpacing: -3,
            }}
          >
            {title}
          </div>
          <div style={{ display: "flex", marginTop: 24, fontSize: 28, color: MUTED }}>
            {meta}
          </div>
        </div>
      </Scene>
    ),
    { ...portfolioCardSize, fonts: fonts() }
  );
}
