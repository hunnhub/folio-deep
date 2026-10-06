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
    <ul className={`flex flex-wrap gap-2 ${className}`}>
      {tags.map((tag) => (
        <li key={tag}>
          <Link
            href={localizePath(`/tags/${tagSlug(tag)}`, locale)}
            className="label inline-block rounded-full border border-line px-2.5 py-1 text-[0.66rem] leading-none transition-colors hover:border-accent hover:text-accent"
          >
            {tag}
          </Link>
        </li>
      ))}
    </ul>
  );
}
