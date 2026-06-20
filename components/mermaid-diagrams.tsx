"use client";

import { useEffect } from "react";

// Mermaid theme variables tuned to the site palette, per colour scheme.
const lightVars: Record<string, string> = {
  background: "#faf9f5",
  primaryColor: "#f0eee6",
  primaryTextColor: "#1f1e1b",
  primaryBorderColor: "#dbd7cc",
  secondaryColor: "#eae7df",
  tertiaryColor: "#faf9f5",
  lineColor: "#9b968b",
  textColor: "#1f1e1b",
  fontSize: "14px",
  actorBkg: "#f0eee6",
  actorBorder: "#dbd7cc",
  actorTextColor: "#1f1e1b",
  signalColor: "#6b6760",
  signalTextColor: "#1f1e1b",
  labelBoxBkgColor: "#f0eee6",
  labelBoxBorderColor: "#dbd7cc",
  noteBkgColor: "#f5ece8",
  noteTextColor: "#9c3b27",
  noteBorderColor: "#d8a896",
};

const darkVars: Record<string, string> = {
  background: "#1a1916",
  primaryColor: "#232220",
  primaryTextColor: "#ecebe5",
  primaryBorderColor: "#3b3934",
  secondaryColor: "#2c2a26",
  tertiaryColor: "#1a1916",
  lineColor: "#a29e94",
  textColor: "#ecebe5",
  fontSize: "14px",
  actorBkg: "#232220",
  actorBorder: "#3b3934",
  actorTextColor: "#ecebe5",
  signalColor: "#a29e94",
  signalTextColor: "#ecebe5",
  labelBoxBkgColor: "#232220",
  labelBoxBorderColor: "#3b3934",
  noteBkgColor: "#2a201b",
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
