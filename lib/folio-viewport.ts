import type { Viewport } from "next";

/**
 * The browser chrome colour for portfolio pages, matching the paper of
 * app/folio.css in each theme. The guides keep the root layout's colours.
 */
export const folioViewport: Viewport = {
  colorScheme: "light dark",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#e8eef3" },
    { media: "(prefers-color-scheme: dark)", color: "#071422" },
  ],
};
