import Link from "next/link";
import { site } from "@/lib/site";
import { Monogram } from "./monogram";

/**
 * The site signature: the monogram tile beside the name, doubling as the home
 * link. The name collapses to just the mark on small screens.
 */
export function Wordmark() {
  return (
    <Link
      href="/"
      aria-label={`${site.name}, home`}
      className="group inline-flex items-center gap-2.5"
    >
      <Monogram className="h-8 w-8 shrink-0 transition-transform duration-300 ease-out group-hover:-rotate-6" />
      <span className="hidden font-display text-[1.15rem] font-medium leading-none tracking-tight text-ink sm:inline">
        {site.name}
      </span>
    </Link>
  );
}
