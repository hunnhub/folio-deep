"use client";

import { useEffect } from "react";

/**
 * Progressive enhancement: after hydration, give every code block a copy
 * button. Done by DOM injection because the code HTML is produced at build
 * time by the Markdown pipeline and rendered as raw HTML. No-ops without JS.
 */
export function CodeCopyEnhancer() {
  useEffect(() => {
    const figures = document.querySelectorAll<HTMLElement>(
      ".prose figure[data-rehype-pretty-code-figure]"
    );

    const cleanups: Array<() => void> = [];

    figures.forEach((figure) => {
      const pre = figure.querySelector("pre");
      if (!pre || figure.dataset.copyReady === "true") return;
      figure.dataset.copyReady = "true";

      const button = document.createElement("button");
      button.type = "button";
      button.className = "code-copy";
      button.textContent = "Copy";
      button.setAttribute("aria-label", "Copy code to clipboard");

      const onClick = async () => {
        const code = pre.querySelector("code")?.innerText ?? pre.innerText;
        try {
          await navigator.clipboard.writeText(code.replace(/\n$/, ""));
          button.textContent = "Copied";
          button.dataset.copied = "true";
          window.setTimeout(() => {
            button.textContent = "Copy";
            delete button.dataset.copied;
          }, 1600);
        } catch {
          button.textContent = "Error";
          window.setTimeout(() => (button.textContent = "Copy"), 1600);
        }
      };

      button.addEventListener("click", onClick);
      figure.appendChild(button);
      cleanups.push(() => {
        button.removeEventListener("click", onClick);
        button.remove();
        delete figure.dataset.copyReady;
      });
    });

    return () => cleanups.forEach((fn) => fn());
  }, []);

  return null;
}
