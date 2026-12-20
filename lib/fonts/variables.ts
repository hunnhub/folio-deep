/**
 * The web fonts are split by family into `guides.ts` and `folio.ts` because
 * next/font preloads a font on every route of the layout whose module graph
 * calls it: one shared module would make each section preload the other's
 * fonts. Neither family sets a class on <html>. Each layout instead writes a
 * `:root` rule naming its fonts, built here, so the root layout stays bare.
 */

type FontObject = { style: { fontFamily: string } };

export function fontVariables(fonts: Record<string, FontObject>): string {
  const declarations = Object.entries(fonts)
    .map(([name, font]) => `--font-${name}:${font.style.fontFamily};`)
    .join("");
  return `:root{${declarations}}`;
}
