import { createHash, createHmac, timingSafeEqual } from "node:crypto";

export const LEARN_ACCESS_COOKIE = "__learn_private_access";

const DEFAULT_SECRET_PARAM = "learn_secret";
const DEFAULT_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 30;
const TOKEN_CONTEXT = "deepak-guides-private-access";

function configuredSecret(): string {
  return process.env.LEARN_SECRET ?? "";
}

function fixedLengthDigest(value: string): Buffer {
  return createHash("sha256").update(value, "utf8").digest();
}

export function isLearnAccessConfigured(): boolean {
  return configuredSecret().length > 0;
}

export function verifyLearnSecret(candidate: string | null): boolean {
  const secret = configuredSecret();
  if (!candidate || !secret) return false;

  return timingSafeEqual(
    fixedLengthDigest(candidate),
    fixedLengthDigest(secret)
  );
}

export function createLearnAccessToken(): string | null {
  const secret = configuredSecret();
  if (!secret) return null;

  const expiresAt =
    Math.floor(Date.now() / 1000) + getLearnCookieMaxAge();
  const payload = `v1.${expiresAt}`;
  const signature = createHmac("sha256", secret)
    .update(`${TOKEN_CONTEXT}:${payload}`, "utf8")
    .digest("base64url");
  return `${payload}.${signature}`;
}

export function verifyLearnAccessToken(candidate: string | undefined): boolean {
  const secret = configuredSecret();
  if (!candidate || !secret) return false;

  const match = candidate.match(/^v1\.(\d{10})\.([A-Za-z0-9_-]{43})$/);
  if (!match) return false;

  const [, expiresAtText, suppliedSignature] = match;
  const expiresAt = Number.parseInt(expiresAtText, 10);
  const now = Math.floor(Date.now() / 1000);
  if (!Number.isSafeInteger(expiresAt) || expiresAt <= now) return false;

  const payload = `v1.${expiresAt}`;
  const expectedSignature = createHmac("sha256", secret)
    .update(`${TOKEN_CONTEXT}:${payload}`, "utf8")
    .digest("base64url");

  return timingSafeEqual(
    fixedLengthDigest(suppliedSignature),
    fixedLengthDigest(expectedSignature)
  );
}

export function getLearnSecretParamName(): string {
  const configured = process.env.LEARN_SECRET_PARAM?.trim() ?? "";
  return /^[a-z0-9_-]{1,64}$/i.test(configured)
    ? configured
    : DEFAULT_SECRET_PARAM;
}

export function getLearnCookieMaxAge(): number {
  const configured = Number.parseInt(
    process.env.LEARN_COOKIE_MAX_AGE_SECONDS ?? "",
    10
  );

  if (!Number.isFinite(configured) || configured <= 0) {
    return DEFAULT_COOKIE_MAX_AGE_SECONDS;
  }

  // Keep accidental configuration from creating an effectively permanent key.
  return Math.min(configured, 60 * 60 * 24 * 365);
}

export function privateCoursesAreGloballyVisible(): boolean {
  if (process.env.NODE_ENV !== "production") return true;
  return process.env.LEARN_VISIBILITY?.trim().toLowerCase() === "all";
}

export const learnAccessCookieOptions = {
  httpOnly: true,
  path: "/learn",
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  priority: "high" as const,
};
