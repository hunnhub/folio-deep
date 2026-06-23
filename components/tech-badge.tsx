"use client";

import { useState } from "react";

type TechBadgeProps = {
  name: string;
  src?: string;
  slug?: string;
  color?: string;
  fallback: string;
};

export function TechBadge({
  name,
  src,
  slug,
  color = "111111",
  fallback,
}: TechBadgeProps) {
  const [failed, setFailed] = useState(false);
  const iconUrl = !failed
    ? src ??
      (slug
        ? `https://cdn.simpleicons.org/${slug}/${color.replace("#", "")}`
        : null)
    : null;

  return (
    <span className="inline-flex min-h-10 items-center gap-2 rounded-md border border-line bg-paper px-2.5 py-1.5 text-sm text-muted transition-colors hover:border-line-strong hover:text-ink">
      <span className="grid h-7 min-w-7 shrink-0 place-items-center rounded-md bg-white px-1 text-[0.58rem] font-semibold leading-none text-faint ring-1 ring-line">
        {iconUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={iconUrl}
            alt=""
            aria-hidden="true"
            className="h-[18px] w-[18px] object-contain"
            onError={() => setFailed(true)}
          />
        ) : (
          fallback
        )}
      </span>
      <span>{name}</span>
    </span>
  );
}
