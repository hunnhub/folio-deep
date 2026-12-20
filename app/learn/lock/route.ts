import { NextResponse } from "next/server";
import {
  learnAccessCookieOptions,
  LEARN_ACCESS_COOKIE,
} from "@/lib/learn-access-core";

export function POST(request: Request) {
  const response = NextResponse.redirect(new URL("/learn", request.url), 303);
  response.cookies.set(LEARN_ACCESS_COOKIE, "", {
    ...learnAccessCookieOptions,
    maxAge: 0,
  });
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}
