import fs from "node:fs";
import path from "node:path";

const COURSES_DIR = path.join(process.cwd(), "content", "courses");

const MIME_TYPES: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
};

export function courseAssetDataUri(
  courseSlug: string,
  assetPath: string
): string | null {
  if (!isSafeCourseSlug(courseSlug)) return null;

  const parts = assetPath.split("/").filter(Boolean);
  if (parts.length === 0 || parts.some((part) => !isSafeAssetPart(part))) {
    return null;
  }

  const assetsDir = path.join(COURSES_DIR, courseSlug, "assets");
  const filePath = path.resolve(assetsDir, ...parts);
  const safeRoot = `${path.resolve(assetsDir)}${path.sep}`;

  if (!filePath.startsWith(safeRoot) || !fs.existsSync(filePath)) {
    return null;
  }

  const mime = MIME_TYPES[path.extname(filePath).toLowerCase()];
  if (!mime) return null;

  const data = fs.readFileSync(filePath).toString("base64");
  return `data:${mime};base64,${data}`;
}

export function learnAssetDataUri(src: string): string | null {
  const match = src.match(/^\/learn\/([^/]+)\/(.+)$/);
  if (!match) return null;

  const [, courseSlug, assetPath] = match;
  return courseAssetDataUri(courseSlug, assetPath);
}

function isSafeCourseSlug(slug: string): boolean {
  return /^[a-z0-9][a-z0-9-]*$/i.test(slug);
}

function isSafeAssetPart(part: string): boolean {
  return (
    part !== "." &&
    part !== ".." &&
    /^[a-z0-9][a-z0-9._-]*$/i.test(part)
  );
}
