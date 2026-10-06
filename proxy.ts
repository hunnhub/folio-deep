import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import {
  createLearnAccessToken,
  getLearnCookieMaxAge,
  getLearnSecretParamName,
  learnAccessCookieOptions,
  LEARN_ACCESS_COOKIE,
  verifyLearnSecret,
} from "@/lib/learn-access-core";
import {
  GERMAN_FIRST_COUNTRIES,
  hasGermanVersion,
  isLocale,
  localizePath,
  LOCALE_COOKIE,
  LOCALE_COOKIE_MAX_AGE,
  LOCALE_PARAM,
  splitLocale,
  type Locale,
} from "@/lib/i18n/config";

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname === "/learn" || pathname.startsWith("/learn/")) {
    return learnProxy(request);
  }
  return languageProxy(request);
}

/**
 * Backward-compatible secret links: validate once, store only a signed token,
 * then immediately redirect to the same URL without the secret parameter.
 * The POST form at /learn/unlock is the preferred entry point because it never
 * puts the secret in browser history or request URLs.
 */
function learnProxy(request: NextRequest) {
  const paramName = getLearnSecretParamName();
  const submittedSecret = request.nextUrl.searchParams.get(paramName);

  if (submittedSecret === null) return NextResponse.next();

  const token = createLearnAccessToken();
  if (!token || !verifyLearnSecret(submittedSecret)) {
    const failureUrl = new URL("/learn/unlock", request.url);
    failureUrl.searchParams.set("error", token ? "invalid" : "unconfigured");
    const response = NextResponse.redirect(failureUrl, 303);
    response.headers.set("Cache-Control", "private, no-store");
    return response;
  }

  const cleanUrl = request.nextUrl.clone();
  cleanUrl.searchParams.delete(paramName);

  const response = NextResponse.redirect(cleanUrl, 303);
  response.cookies.set(LEARN_ACCESS_COOKIE, token, {
    ...learnAccessCookieOptions,
    maxAge: getLearnCookieMaxAge(),
  });
  response.headers.set("Cache-Control", "private, no-store");
  response.headers.set("Referrer-Policy", "no-referrer");
  return response;
}

/* ── Portfolio language ────────────────────────────────────────────────── */

/**
 * Crawlers and link-preview bots always get the URL they asked for, so every
 * language version is indexed and previewed as itself. Each page names its
 * twin with hreflang, which is how search engines pair them.
 */
const BOT =
  /bot|crawl|spider|slurp|mediapartners|facebookexternalhit|embedly|quora link preview|pinterest|vkshare|whatsapp|telegram|discord|slack|linkedin|skype|bingpreview|lighthouse|headless|preview|perplexity|claude|gpt/i;

function redirect(url: URL) {
  const response = NextResponse.redirect(url, 307);
  // The target depends on cookies and location; never let a cache keep it.
  response.headers.set("Cache-Control", "private, no-store");
  response.headers.set("Vary", "Cookie");
  return response;
}

function remember(response: NextResponse, locale: Locale) {
  response.cookies.set(LOCALE_COOKIE, locale, {
    path: "/",
    maxAge: LOCALE_COOKIE_MAX_AGE,
    sameSite: "lax",
  });
  return response;
}

/**
 * Which language a visitor starts in when they have not chosen one: German
 * for a European IP (Vercel's `x-vercel-ip-country`, or Cloudflare's
 * `cf-ipcountry`), English for anywhere else. Without a location header, as
 * on localhost, the browser's first preferred language decides.
 */
function detectLocale(request: NextRequest): Locale {
  const country = (
    request.headers.get("x-vercel-ip-country") ??
    request.headers.get("cf-ipcountry") ??
    ""
  ).toUpperCase();
  if (country && country !== "XX") {
    return GERMAN_FIRST_COUNTRIES.has(country) ? "de" : "en";
  }

  const preferred = (request.headers.get("accept-language") ?? "")
    .split(",")[0]
    ?.trim()
    .toLowerCase();
  return preferred?.startsWith("de") ? "de" : "en";
}

/**
 * Keeps each reader in their language on the portfolio:
 *
 * - `?lang=de` (sent by the switcher) stores the choice and redirects to the
 *   clean URL in that language. A legacy `/en/...` path does the same for
 *   English.
 * - A German URL (/de/...) is always served as asked.
 * - An English URL with a German twin is redirected to /de when the reader
 *   chose German, or has not chosen and is visiting from Europe.
 *
 * Only paths with a twin are touched (see `hasGermanVersion`); guides, feeds,
 * files and agent Markdown are English only and pass straight through.
 */
function languageProxy(request: NextRequest) {
  const url = request.nextUrl;

  // An explicit choice from the switcher.
  const requested = url.searchParams.get(LOCALE_PARAM);
  if (requested !== null) {
    const target = url.clone();
    target.searchParams.delete(LOCALE_PARAM);
    if (!isLocale(requested)) return redirect(target);
    const { path } = splitLocale(url.pathname);
    target.pathname = hasGermanVersion(path)
      ? localizePath(path, requested)
      : localizePath("/", requested);
    return remember(redirect(target), requested);
  }

  // English has no prefix; treat a guessed /en/... as choosing English.
  if (url.pathname === "/en" || url.pathname.startsWith("/en/")) {
    const target = url.clone();
    target.pathname = url.pathname.slice(3) || "/";
    return remember(redirect(target), "en");
  }

  if (splitLocale(url.pathname).locale !== "en") return NextResponse.next();
  if (!hasGermanVersion(url.pathname)) return NextResponse.next();
  if (request.method !== "GET" && request.method !== "HEAD") {
    return NextResponse.next();
  }

  // Agents asking for Markdown get the agent profile via next.config rewrites.
  if (request.headers.get("accept")?.includes("text/markdown")) {
    return NextResponse.next();
  }

  const saved = request.cookies.get(LOCALE_COOKIE)?.value;
  let locale: Locale;
  if (isLocale(saved)) {
    locale = saved;
  } else if (BOT.test(request.headers.get("user-agent") ?? "")) {
    return NextResponse.next();
  } else {
    locale = detectLocale(request);
  }

  if (locale === "en") return NextResponse.next();

  const target = url.clone();
  target.pathname = localizePath(url.pathname, locale);
  return redirect(target);
}

export const config = {
  matcher: [
    "/",
    "/about",
    "/imprint",
    "/privacy",
    "/writing/:path*",
    "/tags/:path*",
    "/de/:path*",
    "/en/:path*",
    "/learn/:path*",
  ],
};
