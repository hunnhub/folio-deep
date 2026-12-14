import { Mona_Sans } from "next/font/google";
import { fontVariables } from "./variables";

/**
 * One family for everything people read: Mona Sans, variable in weight and
 * width.
 */
const mona = Mona_Sans({
  subsets: ["latin", "latin-ext"],
  display: "swap",
  axes: ["wdth"],
});

/** The `:root` rule that names the portfolio's families. */
export const folioFontRule = fontVariables({ mona });
