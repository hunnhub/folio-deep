/**
 * The commerce platform's support assistant in miniature: a question is embedded, its
 * nearest chunks come back from the vector store, and the fine-tuned model
 * answers from them. The still frame shows the whole pipeline at once; when
 * live, each stage lights in order (CSS only, `.vz-rag` in app/folio.css).
 */

export function RagVisual() {
  return (
    <svg
      viewBox="0 0 640 380"
      className="vz-rag"
      style={{ fontFamily: "var(--font-body)", fontVariantNumeric: "tabular-nums" }}
      aria-hidden="true"
    >
      {/* 1. Question */}
      <g>
        <text x="16" y="30" fontSize="10.5" fill="rgba(249,244,237,0.64)">
          Question
        </text>
        <rect x="14" y="40" width="226" height="56" fill="none" stroke="rgba(249,244,237,0.22)" />
        <clipPath id="vz-rag-type">
          <rect className="vz-rag__type" x="24" y="52" width="210" height="36" />
        </clipPath>
        <g clipPath="url(#vz-rag-type)">
          <text x="26" y="66" fontSize="11.5" fill="#f9f4ed">
            Which products are about
          </text>
          <text x="26" y="83" fontSize="11.5" fill="#f9f4ed">
            to run out this week?
          </text>
        </g>
      </g>
    </svg>
  );
}
