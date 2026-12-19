import Link from "next/link";
import { tagSlug } from "@/lib/posts";
import { localizePath, type Locale } from "@/lib/i18n/config";

export function TagList({
  tags,
  className = "",
  locale = "en",
}: {
  tags: string[];
  className?: string;
  locale?: Locale;
}) {
  if (tags.length === 0) return null;

  return (
    <ul className={`flex flex-wrap gap-x-4 gap-y-1 ${className}`}>
      {tags.map((tag) => (
        <li key={tag}>
          <Link
            href={localizePath(`/tags/${tagSlug(tag)}`, locale)}
            className="label text-muted transition-colors hover:text-accent hover:underline"
          >
            {tag}
          </Link>
        </li>
      ))}
    </ul>
  );
}
