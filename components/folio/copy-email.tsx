"use client";

import { useState } from "react";

/**
 * Copies the address for people whose mail link opens the wrong app, or none.
 * The confirmation is announced politely and reverts after a moment.
 */
export function CopyEmail({
  email,
  labels,
}: {
  email: string;
  labels: { copy: string; copied: string };
}) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard can be blocked (insecure context, permissions); the address
      // is on screen as a link either way.
    }
  }

  return (
    <button type="button" onClick={copy} className="folio-btn">
      <span aria-live="polite">{copied ? labels.copied : labels.copy}</span>
    </button>
  );
}
