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

/**
 * Backward-compatible secret links: validate once, store only a signed token,
 * then immediately redirect to the same URL without the secret parameter.
 * The POST form at /learn/unlock is the preferred entry point because it never
 * puts the secret in browser history or request URLs.
 */
export function proxy(request: NextRequest) {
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

export const config = {
  matcher: "/learn/:path*",
};
