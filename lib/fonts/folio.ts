import { Martian_Mono, Mona_Sans } from "next/font/google";
import { fontVariables } from "./variables";

/**
 * One family for everything people read: Mona Sans, variable in weight and
 * width. Martian Mono is for code and for the agent view of the hero.
 */
const mona = Mona_Sans({
  subsets: ["latin", "latin-ext"],
  display: "swap",
  axes: ["wdth"],
});

const martian = Martian_Mono({
  subsets: ["latin"],
  display: "swap",
  axes: ["wdth"],
});

/** The `:root` rule that names the portfolio's families. */
export const folioFontRule = fontVariables({ mona, martian });
