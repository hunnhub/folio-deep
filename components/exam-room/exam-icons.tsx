import type { ReactNode } from "react";

/** Small line icons only the exam room uses. */
function Svg({ children }: { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className="er-icon"
    >
      {children}
    </svg>
  );
}

export function StrikeIcon() {
  return (
    <Svg>
      <path d="M4 12h16" />
      <path d="M8 7.5C8.6 5.9 10.2 5 12.2 5c2.3 0 3.8 1.1 3.8 2.6" />
      <path d="M16 16.4c-.6 1.6-2.2 2.6-4.3 2.6-2.4 0-4-1.2-4-2.9" />
    </Svg>
  );
}

export function BoardIcon() {
  return (
    <Svg>
      <rect x="3" y="4" width="18" height="13" rx="1" />
      <path d="M8 21l4-4 4 4" />
      <path d="M7.5 12.5c1.5-3.5 3-3.5 4 0s2.5 1 5-3" />
    </Svg>
  );
}

export function TextSizeIcon() {
  return (
    <Svg>
      <path d="M3 18L8 6l5 12" />
      <path d="M4.7 14h6.6" />
      <path d="M15 18l3-7 3 7" />
      <path d="M16 15.7h4" />
    </Svg>
  );
}

export function FullscreenIcon() {
  return (
    <Svg>
      <path d="M4 9V4h5" />
      <path d="M20 9V4h-5" />
      <path d="M4 15v5h5" />
      <path d="M20 15v5h-5" />
    </Svg>
  );
}

export function ExitIcon() {
  return (
    <Svg>
      <path d="M10 4H5v16h5" />
      <path d="M10 12h10" />
      <path d="M16 8l4 4-4 4" />
    </Svg>
  );
}

export function CrossIcon() {
  return (
    <Svg>
      <path d="M7 7l10 10M17 7L7 17" />
    </Svg>
  );
}
