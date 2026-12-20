"use client";

import { useEffect } from "react";

/**
 * Sets <html lang> while a translated section is on screen, and puts the
 * previous value back when the reader navigates out of it.
 *
 * The root layout renders `lang="en"` for the whole app and stays static, so
 * the German layout also wraps its content in a `lang="de"` element and the
 * server sends `Content-Language: de` for /de (see next.config.ts). This
 * component brings the document element itself in line once React is
 * running, which is what screen readers and the browser's translate prompt
 * look at.
 */
export function DocumentLang({ lang }: { lang: string }) {
  useEffect(() => {
    const root = document.documentElement;
    const previous = root.lang;
    root.lang = lang;
    return () => {
      root.lang = previous;
    };
  }, [lang]);

  return null;
}
