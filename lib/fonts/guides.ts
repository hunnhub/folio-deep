import { Hanken_Grotesk } from "next/font/google";
import { fontVariables } from "./variables";

/**
 * Deepak Guides reads in one clean sans, Hanken Grotesk, for headings and
 * body.
 */
const hanken = Hanken_Grotesk({
  subsets: ["latin"],
  display: "swap",
});

/** The `:root` rule that names the guides' families. */
export const guidesFontRule = fontVariables({ hanken });
