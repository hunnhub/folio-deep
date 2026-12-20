import type { ReactNode } from "react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { RouteTransition } from "@/components/folio/route-transition";
import { Reveals } from "@/components/folio/reveals";
import { folioFontRule } from "@/lib/fonts/folio";
import type { Locale } from "@/lib/i18n/config";

/**
 * The portfolio's chrome around a page: its fonts, its header and footer, and
 * the `data-site="folio"` marker that app/folio.css hangs every portfolio
 * token and style on. Each layout that uses it also imports app/folio.css
 * (global CSS may only be imported from the app directory).
 */
export function FolioShell({
  locale = "en",
  children,
}: {
  locale?: Locale;
  children: ReactNode;
}) {
  return (
    <div data-site="folio" className="flex flex-1 flex-col">
      {/* Names the portfolio's fonts on :root (see lib/fonts). */}
      <style dangerouslySetInnerHTML={{ __html: folioFontRule }} />
      <SiteHeader locale={locale} />
      <main id="main" className="flex-1">
        <RouteTransition>{children}</RouteTransition>
      </main>
      <SiteFooter locale={locale} />
      <Reveals />
    </div>
  );
}
