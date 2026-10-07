"use client";

import { useState } from "react";

type TechBadgeProps = {
  name: string;
  /** A logo served by this site (see lib/tech-icons.ts); never a third-party URL. */
  src?: string;
  fallback: string;
};

export function TechBadge({ name, src, fallback }: TechBadgeProps) {
  const [failed, setFailed] = useState(false);
  const iconUrl = !failed ? src ?? null : null;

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
            // An image that failed before hydration never fires onError, so
            // check once it is attached as well.
            ref={(img) => {
              if (img?.complete && img.naturalWidth === 0) setFailed(true);
            }}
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
