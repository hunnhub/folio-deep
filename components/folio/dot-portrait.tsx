"use client";

import { useEffect, useRef } from "react";
import { useHeroView } from "./hero-frame";

/** How a machine might see the portrait: one dot per cell, sized by light. */
const CELL = 6;
const DOT = "244, 190, 143";

/**
 * The portrait as a dot matrix, drawn whenever the hero is in the agent view
 * and swept in row by row. Bright skin becomes large dots, the dark shirt and
 * hair small ones, the transparent background nothing.
 */
export function DotPortrait({ src }: { src: string }) {
  const { view } = useHeroView();
  const canvas = useRef<HTMLCanvasElement>(null);
  const drawn = useRef<string | null>(null);

  useEffect(() => {
    const el = canvas.current;
    if (view !== "agent" || !el) return;

    const image = new Image();
    image.src = src;
    const ready = image.decode().catch(
      () =>
        new Promise<void>((resolve, reject) => {
          if (image.complete && image.naturalWidth) return resolve();
          image.onload = () => resolve();
          image.onerror = reject;
        })
    );

    const draw = () => {
      const width = el.clientWidth;
      const height = el.clientHeight;
      const key = `${width}x${height}`;
      if (!width || !height || drawn.current === key) return;

      ready
        .then(() => {
          const dpr = Math.min(window.devicePixelRatio || 1, 2);
          el.width = Math.round(width * dpr);
          el.height = Math.round(height * dpr);
          const ctx = el.getContext("2d");
          if (!ctx) return;
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

          // Sample the photo at one pixel per cell, fitted like the <img>:
          // full width, anchored to the top, the rest cropped.
          const cols = Math.floor(width / CELL);
          const rows = Math.floor(height / CELL);
          const sample = document.createElement("canvas");
          sample.width = cols;
          sample.height = rows;
          const sctx = sample.getContext("2d", { willReadFrequently: true });
          if (!sctx) return;
          const scale = cols / image.naturalWidth;
          sctx.drawImage(image, 0, 0, cols, image.naturalHeight * scale);
          const { data } = sctx.getImageData(0, 0, cols, rows);

          const drawRow = (row: number) => {
            const fade = Math.min(1, Math.max(0, (rows - row) / (rows * 0.28)));
            for (let col = 0; col < cols; col++) {
              const i = (row * cols + col) * 4;
              const alpha = data[i + 3] / 255;
              if (alpha < 0.1) continue;
              const luma =
                (0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]) /
                255;
              // Stretch the mid-tones so eyes, brows and glasses read as shapes.
              const t = Math.min(1, Math.max(0, (luma - 0.14) / 0.68));
              const light = t * t * (3 - 2 * t);
              const radius = (0.14 + light * 0.86) * (CELL / 2) * 0.94;
              ctx.fillStyle = `rgba(${DOT}, ${(0.28 + light * 0.72) * alpha * fade})`;
              ctx.beginPath();
              ctx.arc(col * CELL + CELL / 2, row * CELL + CELL / 2, radius, 0, Math.PI * 2);
              ctx.fill();
            }
          };

          ctx.clearRect(0, 0, width, height);
          let row = 0;
          const complete = () => {
            while (row < rows) drawRow(row++);
            drawn.current = key;
          };

          complete();
        })
        .catch(() => {
          // Without the image the agent view simply shows no portrait.
        });
    };

    const observer = new ResizeObserver(draw);
    observer.observe(el);

    return () => {
      observer.disconnect();
    };
  }, [view, src]);

  return <canvas ref={canvas} aria-hidden="true" />;
}
