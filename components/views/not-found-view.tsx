import Link from "next/link";
import { localizePath, type Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionary";

export function NotFoundView({ locale }: { locale: Locale }) {
  const t = getDictionary(locale).notFound;

  return (
    <div className="mx-auto flex min-h-[60vh] max-w-3xl flex-col justify-center px-6 py-24">
      <p className="label mb-5">{t.code}</p>
      <h1 className="max-w-xl text-balance font-display text-4xl font-medium leading-tight tracking-tight sm:text-5xl">
        {t.title}
      </h1>
      <p className="mt-5 max-w-md font-serif text-lg leading-relaxed text-muted">
        {t.body}
      </p>
      <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-3">
        <Link
          href={localizePath("/", locale)}
          className="group inline-flex items-center gap-2 font-display text-lg text-ink"
        >
          <span className="border-b border-accent pb-0.5">{t.home}</span>
          <span
            aria-hidden
            className="text-accent transition-transform duration-200 group-hover:translate-x-1"
          >
            →
          </span>
        </Link>
        <Link href={localizePath("/writing", locale)} className="link text-muted">
          {t.writing}
        </Link>
      </div>
    </div>
  );
}
