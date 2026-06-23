export const LEARN_ACCESS_COOKIE = "__learn_access";
export const LEARN_SECRET_HEADER = "x-learn-secret";

export type LearnVisibility = "public" | "private" | "off";

const DEFAULT_SECRET_PARAM = "learn_secret";
const DEFAULT_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 30;

function normalize(value: string | undefined): string {
  return value?.trim().toLowerCase() ?? "";
}

export function getLearnVisibility(): LearnVisibility {
  const value = normalize(process.env.LEARN_VISIBILITY);

  if (["public", "enabled", "enable", "on", "true", "1"].includes(value)) {
    return "public";
  }

  if (["off", "disabled", "disable", "false", "0"].includes(value)) {
    return "off";
  }

  if (["private", "secret", "hidden"].includes(value)) {
    return "private";
  }

  return process.env.NODE_ENV === "production" ? "private" : "public";
}

export function isLearnPublic(): boolean {
  return getLearnVisibility() === "public";
}

export function isLearnDiscoverable(): boolean {
  return isLearnPublic();
}

export function isLearnOff(): boolean {
  return getLearnVisibility() === "off";
}

export function areLearnRoutesEnabled(): boolean {
  const visibility = getLearnVisibility();

  return (
    process.env.NODE_ENV !== "production" ||
    visibility === "public" ||
    (visibility === "private" && Boolean(getLearnSecret()))
  );
}

export function getLearnSecret(): string {
  return process.env.LEARN_SECRET?.trim() ?? "";
}

export function getLearnSecretParam(): string {
  const param = process.env.LEARN_SECRET_PARAM?.trim();
  return param || DEFAULT_SECRET_PARAM;
}

export function getLearnCookieMaxAgeSeconds(): number {
  const raw = process.env.LEARN_COOKIE_MAX_AGE_SECONDS;
  const seconds = raw ? Number.parseInt(raw, 10) : NaN;

  return Number.isFinite(seconds) && seconds > 0
    ? seconds
    : DEFAULT_COOKIE_MAX_AGE_SECONDS;
}
