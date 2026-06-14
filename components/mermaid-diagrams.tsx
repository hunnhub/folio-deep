"use client";

import { useEffect } from "react";

// Mermaid theme variables tuned to the site palette, per colour scheme.
const lightVars: Record<string, string> = {
  background: "#fbf8f1",
  primaryColor: "#f4eede",
  primaryTextColor: "#211e1a",
  primaryBorderColor: "#d6cab2",
  secondaryColor: "#efe7d6",
  tertiaryColor: "#fbf8f1",
  lineColor: "#9a9081",
  textColor: "#211e1a",
  fontSize: "14px",
  actorBkg: "#f4eede",
  actorBorder: "#d6cab2",
  actorTextColor: "#211e1a",
  signalColor: "#6e675b",
  signalTextColor: "#211e1a",
  labelBoxBkgColor: "#f4eede",
  labelBoxBorderColor: "#d6cab2",
  noteBkgColor: "#f7ece8",
  noteTextColor: "#9c3b27",
  noteBorderColor: "#d8a896",
};

const darkVars: Record<string, string> = {
  background: "#15130d",
  primaryColor: "#1d1a13",
  primaryTextColor: "#ece5d6",
  primaryBorderColor: "#3a3427",
  secondaryColor: "#211e17",
  tertiaryColor: "#15130d",
  lineColor: "#a39a87",
  textColor: "#ece5d6",
  fontSize: "14px",
  actorBkg: "#1d1a13",
  actorBorder: "#3a3427",
  actorTextColor: "#ece5d6",
  signalColor: "#a39a87",
  signalTextColor: "#ece5d6",
  labelBoxBkgColor: "#1d1a13",
  labelBoxBorderColor: "#3a3427",
  noteBkgColor: "#2a1f18",
  noteTextColor: "#e0875c",
  noteBorderColor: "#5a4636",
};

/**
 * Renders any `<div class="mermaid">` blocks in the article into real diagrams
 * after hydration. Mermaid is loaded lazily (only on pages that have a
 * diagram) and re-rendered when the theme changes.
 */
export function MermaidDiagrams() {
  useEffect(() => {
    const nodes = Array.from(
      document.querySelectorAll<HTMLElement>(".prose .mermaid")
    );
    if (nodes.length === 0) return;

    nodes.forEach((node, index) => {
      if (!node.dataset.src) node.dataset.src = node.textContent ?? "";
      if (!node.id) node.id = `mermaid-${index}`;
    });

    let cancelled = false;
    type MermaidApi = (typeof import("mermaid"))["default"];
    let mermaid: MermaidApi | null = null;

    async function render() {
      if (!mermaid) mermaid = (await import("mermaid")).default;
      if (cancelled) return;

      const dark = document.documentElement.dataset.theme === "dark";
      mermaid.initialize({
        startOnLoad: false,
        securityLevel: "strict",
        theme: "base",
        themeVariables: dark ? darkVars : lightVars,
        fontFamily: "var(--font-mono), ui-monospace, monospace",
        // Wide left-to-right flowcharts render at full size and scroll
        // horizontally instead of shrinking to an unreadable strip.
        flowchart: { useMaxWidth: false, htmlLabels: true, padding: 18 },
        // Sequence diagrams read fine scaled to the column width.
        sequence: { useMaxWidth: true, wrap: true },
      });

      nodes.forEach((node) => {
        node.removeAttribute("data-processed");
        node.innerHTML = node.dataset.src ?? "";
      });

      try {
        await mermaid.run({ nodes, suppressErrors: true });
      } catch {
        // If a diagram fails to parse, the source text stays visible.
      }
    }

    render();

    const observer = new MutationObserver((mutations) => {
      if (mutations.some((m) => m.attributeName === "data-theme")) render();
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });

    return () => {
      cancelled = true;
      observer.disconnect();
    };
  }, []);

  return null;
}
