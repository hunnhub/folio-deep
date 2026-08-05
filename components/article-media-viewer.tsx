"use client";

import { useEffect, useRef, useState } from "react";

type MediaKind = "image" | "diagram";

type Preview = {
  alt: string;
  caption?: string;
  kind: MediaKind;
  objectUrl?: string;
  src: string;
};

const TRIGGER_SELECTOR = "[data-article-media-trigger]";

function createTrigger(kind: MediaKind) {
  const label = kind === "diagram" ? "diagram" : "image";
  const button = document.createElement("button");
  button.type = "button";
  button.className = "article-media-open";
  button.dataset.articleMediaTrigger = "true";
  button.dataset.articleMediaKind = kind;
  button.setAttribute("aria-label", `View ${label} full screen`);
  button.title = `View ${label} full screen`;
  button.innerHTML =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>';
  return button;
}

function diagramPreview(frame: HTMLElement): Preview | null {
  const svg = frame.querySelector<SVGSVGElement>(".mermaid svg");
  if (!svg) return null;

  const clone = svg.cloneNode(true) as SVGSVGElement;
  clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  clone.style.maxWidth = "none";

  const source = new XMLSerializer().serializeToString(clone);
  const objectUrl = URL.createObjectURL(
    new Blob([source], { type: "image/svg+xml;charset=utf-8" })
  );
  const title = svg.querySelector("title")?.textContent?.trim();

  return {
    alt: title || "Expanded article diagram",
    kind: "diagram",
    objectUrl,
    src: objectUrl,
  };
}

function imagePreview(frame: HTMLElement): Preview | null {
  const image = frame.querySelector<HTMLImageElement>("img");
  if (!image) return null;

  const caption = image
    .closest("figure")
    ?.querySelector("figcaption")
    ?.textContent?.trim();

  return {
    alt:
      image.getAttribute("alt")?.trim() ||
      caption ||
      "Expanded article image",
    caption: caption || undefined,
    kind: "image",
    src: image.currentSrc || image.src,
  };
}

/**
 * Progressively enhances Markdown images and Mermaid diagrams with a compact
 * full-screen control. The article HTML is generated outside React, so the
 * controls are attached after hydration and after Mermaid finishes rendering.
 */
export function ArticleMediaViewer() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const openerRef = useRef<HTMLButtonElement | null>(null);
  const [preview, setPreview] = useState<Preview | null>(null);

  useEffect(() => {
    const root = document.querySelector<HTMLElement>(".prose");
    if (!root) return;

    const buttons: HTMLButtonElement[] = [];
    const createdFrames: HTMLElement[] = [];
    const existingFrames = new Set<HTMLElement>();
    const markedImages = new Set<HTMLImageElement>();
    const markedDiagrams = new Set<HTMLElement>();
    let animationFrame: number | null = null;
    let disposed = false;

    const addButton = (frame: HTMLElement, kind: MediaKind) => {
      frame.classList.add("article-media-zoomable");
      frame.dataset.articleMediaKind = kind;
      const button = createTrigger(kind);
      frame.appendChild(button);
      buttons.push(button);
    };

    const enhanceImage = (image: HTMLImageElement) => {
      if (
        image.dataset.articleMediaReady === "true" ||
        image.closest(".mermaid") ||
        image.closest("figure[data-rehype-pretty-code-figure]")
      ) {
        return;
      }

      const figure = image.closest<HTMLElement>("figure");
      if (
        figure &&
        root.contains(figure) &&
        figure.querySelectorAll("img").length === 1
      ) {
        image.dataset.articleMediaReady = "true";
        markedImages.add(image);
        existingFrames.add(figure);
        addButton(figure, "image");
        return;
      }

      let media: HTMLElement = image.closest("picture") ?? image;
      const link = media.closest<HTMLAnchorElement>("a");
      if (link && root.contains(link)) media = link;
      if (!media.parentNode) return;

      const frame = document.createElement("span");
      frame.className = "article-media-frame article-media-frame--image";
      media.parentNode.insertBefore(frame, media);
      frame.appendChild(media);
      createdFrames.push(frame);

      image.dataset.articleMediaReady = "true";
      markedImages.add(image);
      addButton(frame, "image");
    };

    const enhanceDiagram = (diagram: HTMLElement) => {
      if (
        diagram.dataset.articleMediaReady === "true" ||
        !diagram.querySelector("svg") ||
        !diagram.parentNode
      ) {
        return;
      }

      const frame = document.createElement("div");
      frame.className = "article-media-frame article-media-frame--diagram";
      diagram.parentNode.insertBefore(frame, diagram);
      frame.appendChild(diagram);
      createdFrames.push(frame);

      diagram.dataset.articleMediaReady = "true";
      markedDiagrams.add(diagram);
      addButton(frame, "diagram");
    };

    const enhanceAll = () => {
      root.querySelectorAll<HTMLImageElement>("img").forEach(enhanceImage);
      root
        .querySelectorAll<HTMLElement>(".mermaid")
        .forEach(enhanceDiagram);
    };

    const scheduleEnhancement = () => {
      if (animationFrame !== null || disposed) return;
      animationFrame = window.requestAnimationFrame(() => {
        animationFrame = null;
        enhanceAll();
      });
    };

    const onClick = (event: MouseEvent) => {
      if (!(event.target instanceof Element)) return;
      const button = event.target.closest<HTMLButtonElement>(TRIGGER_SELECTOR);
      if (!button || !root.contains(button)) return;

      const frame = button.closest<HTMLElement>(".article-media-zoomable");
      if (!frame) return;

      const nextPreview =
        button.dataset.articleMediaKind === "diagram"
          ? diagramPreview(frame)
          : imagePreview(frame);
      if (!nextPreview) return;

      openerRef.current = button;
      setPreview(nextPreview);
    };

    enhanceAll();
    root.addEventListener("click", onClick);

    const observer = new MutationObserver(scheduleEnhancement);
    observer.observe(root, { childList: true, subtree: true });

    return () => {
      disposed = true;
      observer.disconnect();
      root.removeEventListener("click", onClick);
      if (animationFrame !== null) {
        window.cancelAnimationFrame(animationFrame);
      }

      buttons.forEach((button) => button.remove());
      existingFrames.forEach((frame) => {
        frame.classList.remove("article-media-zoomable");
        delete frame.dataset.articleMediaKind;
      });
      markedImages.forEach((image) => delete image.dataset.articleMediaReady);
      markedDiagrams.forEach(
        (diagram) => delete diagram.dataset.articleMediaReady
      );
      createdFrames.reverse().forEach((frame) => {
        if (frame.parentNode) frame.replaceWith(...Array.from(frame.childNodes));
      });
    };
  }, []);

  useEffect(() => {
    if (!preview) return;
    const dialog = dialogRef.current;
    if (!dialog || dialog.open) return;

    if (typeof dialog.showModal === "function") dialog.showModal();
    else dialog.setAttribute("open", "");
  }, [preview]);

  useEffect(() => {
    return () => {
      if (preview?.objectUrl) URL.revokeObjectURL(preview.objectUrl);
    };
  }, [preview]);

  const restoreFocus = () => {
    setPreview(null);
    window.requestAnimationFrame(() => {
      openerRef.current?.focus({ preventScroll: true });
    });
  };

  const close = () => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (typeof dialog.close === "function" && dialog.open) dialog.close();
    else {
      dialog.removeAttribute("open");
      restoreFocus();
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className="article-media-viewer"
      aria-labelledby="article-media-viewer-title"
      onClose={restoreFocus}
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <div className="article-media-viewer__panel">
        <header className="article-media-viewer__header">
          <p id="article-media-viewer-title" className="label text-ink">
            {preview?.kind === "diagram" ? "Diagram view" : "Image view"}
          </p>
          <button
            type="button"
            className="article-media-viewer__close"
            aria-label="Close full-screen view"
            onClick={close}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="m6 6 12 12M18 6 6 18" />
            </svg>
          </button>
        </header>

        <div className="article-media-viewer__stage">
          {preview && (
            // eslint-disable-next-line @next/next/no-img-element -- the viewer reuses arbitrary Markdown and generated SVG sources
            <img
              className="article-media-viewer__image"
              src={preview.src}
              alt={preview.alt}
              draggable="false"
            />
          )}
        </div>

        {preview?.caption && (
          <p className="article-media-viewer__caption">{preview.caption}</p>
        )}
      </div>
    </dialog>
  );
}
