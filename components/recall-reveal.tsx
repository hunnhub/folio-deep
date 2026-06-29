"use client";

import { useEffect } from "react";

export function RecallRevealEnhancer() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>(".prose");
    if (!root) return;

    const onClick = (event: MouseEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) return;

      const button = target.closest<HTMLButtonElement>(
        ".recall-reveal__button"
      );
      if (!button || !root.contains(button)) return;

      const wrapper = button.closest<HTMLElement>(".recall-reveal");
      if (!wrapper) return;

      const revealed = wrapper.dataset.revealed !== "true";
      const text = wrapper.querySelector<HTMLElement>(".recall-reveal__text");
      const buttonText = button.querySelector<HTMLElement>(
        ".recall-reveal__button-text"
      );

      wrapper.dataset.revealed = String(revealed);
      button.setAttribute("aria-expanded", String(revealed));
      if (text) text.setAttribute("aria-hidden", String(!revealed));
      if (buttonText) buttonText.textContent = revealed ? "Hide" : "Reveal";
    };

    root.addEventListener("click", onClick);
    return () => root.removeEventListener("click", onClick);
  }, []);

  return null;
}
