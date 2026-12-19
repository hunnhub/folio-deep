import Link from "next/link";
import { localizePath, type Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionary";

/** The 404: the same town with every light out. */
export function NotFoundView({ locale }: { locale: Locale }) {
  const t = getDictionary(locale).notFound;

  return (
    <section className="f-lost">
      <div aria-hidden className="f-lost__land" />
      <div className="folio-wrap grid justify-items-start gap-6">
        <p className="text-muted">{t.code}</p>
        <h1 className="max-w-[15ch] text-balance text-[clamp(2.4rem,6vw,5.6rem)] font-semibold leading-[1] !tracking-[-0.04em]">
          {t.title}
        </h1>
        <p className="max-w-[46ch] text-[1.1rem] leading-relaxed text-muted">{t.body}</p>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3 pt-2">
          <Link
            href={localizePath("/", locale)}
            className="folio-btn folio-btn--signal"
          >
            {t.home}
          </Link>
          <Link href={localizePath("/writing", locale)} className="f-more">
            {t.writing}
          </Link>
        </div>
      </div>
    </section>
  );
}
