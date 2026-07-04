import { Fragment } from "react";
import { matchRanges } from "@/lib/search-text";

/**
 * Text with the parts that match a search query wrapped in a quiet accent
 * mark. Tokens must already be folded (see lib/search-text); pass the result
 * of `tokenize(query)`.
 */
export function MarkedText({
  text,
  tokens,
}: {
  text: string;
  tokens: string[];
}) {
  const ranges = tokens.length > 0 ? matchRanges(text, tokens) : [];
  if (ranges.length === 0) return <>{text}</>;

  const parts: React.ReactNode[] = [];
  let cursor = 0;
  for (const range of ranges) {
    if (range.start > cursor) {
      parts.push(
        <Fragment key={`t${cursor}`}>{text.slice(cursor, range.start)}</Fragment>
      );
    }
    parts.push(
      <mark key={`m${range.start}`} className="search-hit">
        {text.slice(range.start, range.end)}
      </mark>
    );
    cursor = range.end;
  }
  if (cursor < text.length) {
    parts.push(<Fragment key={`t${cursor}`}>{text.slice(cursor)}</Fragment>);
  }
  return <>{parts}</>;
}
