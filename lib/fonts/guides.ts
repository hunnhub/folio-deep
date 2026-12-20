import { Hanken_Grotesk, JetBrains_Mono } from "next/font/google";
import { fontVariables } from "./variables";

/**
 * Deepak Guides reads in one clean sans, Hanken Grotesk, for headings and
 * body, with JetBrains Mono for code, labels and dates.
 */
const hanken = Hanken_Grotesk({
  subsets: ["latin"],
  display: "swap",
});

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  display: "swap",
});

/** The `:root` rule that names the guides' families. */
export const guidesFontRule = fontVariables({ hanken, jetbrains });
