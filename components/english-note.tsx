/**
 * A quiet pill on German pages saying the essays themselves are in English,
 * so nobody is surprised by the language change one click later. Renders
 * nothing when given no text (the English pages pass an empty string).
 */
export function EnglishNote({
  text,
  className = "",
}: {
  text: string;
  className?: string;
}) {
  if (!text) return null;

  return (
    <p
      className={`inline-flex items-center gap-2 rounded-full border border-line bg-surface/50 px-3 py-1.5 text-[0.8rem] leading-snug text-muted ${className}`}
    >
      <span
        aria-hidden
        className="font-mono text-[0.62rem] font-semibold tracking-[0.08em] text-faint"
      >
        EN
      </span>
      {text}
    </p>
  );
}
