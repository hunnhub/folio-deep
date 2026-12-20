import { NextResponse } from "next/server";
import {
  createLearnAccessToken,
  getLearnCookieMaxAge,
  learnAccessCookieOptions,
  LEARN_ACCESS_COOKIE,
  verifyLearnSecret,
} from "@/lib/learn-access-core";

function redirect(request: Request, path: string) {
  const response = NextResponse.redirect(new URL(path, request.url), 303);
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

export async function POST(request: Request) {
  const formData = await request.formData();
  const submitted = formData.get("secret");
  const secret = typeof submitted === "string" ? submitted : null;
  const token = createLearnAccessToken();

  if (!token) return redirect(request, "/learn/unlock?error=unconfigured");
  if (!secret || secret.length > 4096 || !verifyLearnSecret(secret)) {
    return redirect(request, "/learn/unlock?error=invalid");
  }

  const response = redirect(request, "/learn");
  response.cookies.set(LEARN_ACCESS_COOKIE, token, {
    ...learnAccessCookieOptions,
    maxAge: getLearnCookieMaxAge(),
  });
  return response;
}
