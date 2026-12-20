/**
 * A quiet line on German pages saying the essays themselves are in English,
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
    <p className={`text-[0.95rem] leading-snug text-muted ${className}`}>{text}</p>
  );
}
