"use client";

import { openConsentSettings } from "./consent-store";

/**
 * Reopens the analytics banner so a reader can change or withdraw their
 * choice at any time. Styled by the caller so it can sit in a footer row or
 * inside running text.
 */
export function ConsentSettingsButton({
  label,
  className = "",
}: {
  label: string;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={openConsentSettings}
      aria-haspopup="dialog"
      className={className}
    >
      {label}
    </button>
  );
}
