import { NextResponse, type NextRequest } from "next/server";
import {
  getLearnCookieMaxAgeSeconds,
  getLearnSecret,
  getLearnSecretParam,
  getLearnVisibility,
  LEARN_ACCESS_COOKIE,
  LEARN_SECRET_HEADER,
} from "./lib/learn-visibility";

const PRIVATE_ROBOTS = "noindex, nofollow, noarchive, nosnippet";

export const config = {
  matcher: "/learn/:path*",
};

export async function proxy(request: NextRequest) {
  const visibility = getLearnVisibility();

  if (visibility === "public") {
    return NextResponse.next();
  }

  if (visibility === "off") {
    return notFound();
  }

  const secret = getLearnSecret();

  if (!secret) {
    return notFound();
  }

  const secretHash = await hash(secret);

  if (getQuerySecret(request) === secret) {
    return grantPrivateAccess(request, secretHash);
  }

  if (request.headers.get(LEARN_SECRET_HEADER) === secret) {
    return privateResponse();
  }

  if (request.cookies.get(LEARN_ACCESS_COOKIE)?.value === secretHash) {
    return privateResponse();
  }

  return notFound();
}

export default proxy;

function getQuerySecret(request: NextRequest): string | null {
  return request.nextUrl.searchParams.get(getLearnSecretParam());
}

async function grantPrivateAccess(request: NextRequest, secretHash: string) {
  const url = request.nextUrl.clone();
  url.searchParams.delete(getLearnSecretParam());

  const response = NextResponse.redirect(url);
  setPrivateHeaders(response);
  response.cookies.set({
    name: LEARN_ACCESS_COOKIE,
    value: secretHash,
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    path: "/learn",
    maxAge: getLearnCookieMaxAgeSeconds(),
  });

  return response;
}

function privateResponse() {
  const response = NextResponse.next();
  setPrivateHeaders(response);
  return response;
}

function notFound() {
  return new NextResponse("Not Found", {
    status: 404,
    headers: {
      "cache-control": "no-store",
      "content-type": "text/plain; charset=utf-8",
      "x-robots-tag": PRIVATE_ROBOTS,
    },
  });
}

function setPrivateHeaders(response: NextResponse) {
  response.headers.set("cache-control", "private, no-store");
  response.headers.set("x-robots-tag", PRIVATE_ROBOTS);
}

async function hash(value: string): Promise<string> {
  const data = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", data);

  return [...new Uint8Array(digest)]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}
