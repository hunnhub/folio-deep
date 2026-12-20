/**
 * The commerce platform's support assistant in miniature: a question is embedded, its
 * nearest chunks come back from the vector store, and the fine-tuned model
 * answers from them. The still frame shows the whole pipeline at once; when
 * live, each stage lights in order (CSS only, `.vz-rag` in app/folio.css).
 */

// Fixed points so the server and client draw the same store.
const store = [
  [18, 22], [34, 64], [52, 18], [61, 47], [77, 76], [88, 30], [97, 58],
  [109, 14], [118, 83], [126, 41], [138, 66], [146, 24], [154, 52], [162, 80],
  [28, 44], [44, 86], [70, 60], [84, 12], [101, 38], [131, 10], [158, 36],
  [12, 70], [66, 90], [113, 64], [141, 88],
];
const nearest = [9, 12, 18];
const query = [124, 46];
const embedding = [0.62, 0.3, 0.84, 0.46, 0.18, 0.72, 0.55, 0.9, 0.35, 0.68, 0.24, 0.78];
const chunks = [
  "inventory.csv, row 412",
  "reorder-rules.md, section 3",
  "supplier-faq, page 2",
];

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

      {/* 2. Embedding */}
      <g>
        <text x="270" y="30" fontSize="10.5" fill="rgba(249,244,237,0.64)">
          Embedding
        </text>
        {embedding.map((value, i) => (
          <rect
            key={i}
            className="vz-rag__dim"
            style={{ animationDelay: `${i * 0.04}s` }}
            x={270 + i * 8}
            y={96 - value * 52}
            width="5"
            height={value * 52}
            fill={i % 4 === 2 ? "#f4be8f" : "rgba(249,244,237,0.7)"}
          />
        ))}
        <text x="270" y="112" fontSize="9" fill="rgba(249,244,237,0.64)">
          [0.62, 0.30, 0.84, ...]
        </text>
      </g>

      {/* 3. Vector store */}
      <g transform="translate(424 20)">
        <text x="0" y="10" fontSize="10.5" fill="rgba(249,244,237,0.64)">
          Pinecone, nearest three
        </text>
        <rect x="0" y="20" width="200" height="100" fill="none" stroke="rgba(249,244,237,0.14)" />
        <g transform="translate(10 20)">
          {nearest.map((index) => (
            <line
              key={`l${index}`}
              className="vz-rag__link"
              x1={query[0]}
              y1={query[1]}
              x2={store[index][0]}
              y2={store[index][1]}
              stroke="#f4be8f"
              strokeWidth="1"
            />
          ))}
          {store.map(([x, y], index) => (
            <circle
              key={index}
              cx={x}
              cy={y}
              r={nearest.includes(index) ? 3.2 : 2.2}
              className={nearest.includes(index) ? "vz-rag__hit" : undefined}
              fill={nearest.includes(index) ? "#f4be8f" : "rgba(249,244,237,0.35)"}
            />
          ))}
          <rect x={query[0] - 4} y={query[1] - 4} width="8" height="8" fill="#f9f4ed" />
        </g>
      </g>

      {/* Connectors */}
      <g stroke="rgba(249,244,237,0.18)" fill="none">
        <path d="M240 68 H262" />
        <path d="M372 68 H416" />
        <path d="M524 142 V170 H120 V196" />
      </g>
      <rect className="vz-rag__packet vz-rag__packet--a" x="246" y="65" width="6" height="6" fill="#f4be8f" />
      <rect className="vz-rag__packet vz-rag__packet--b" x="384" y="65" width="6" height="6" fill="#f4be8f" />

      {/* 4. Context */}
      <g>
        <text x="16" y="190" fontSize="10.5" fill="rgba(249,244,237,0.64)">
          Context
        </text>
        {chunks.map((chunk, i) => (
          <g key={chunk} className="vz-rag__chunk" style={{ animationDelay: `${i * 0.25}s` }}>
            <rect x="14" y={202 + i * 40} width="212" height="32" fill="rgba(249,244,237,0.04)" stroke="rgba(249,244,237,0.16)" />
            <rect x="14" y={202 + i * 40} width="2" height="32" fill="#f4be8f" />
            <text x="26" y={222 + i * 40} fontSize="10" fill="rgba(249,244,237,0.75)">
              {chunk}
            </text>
          </g>
        ))}
      </g>
      <path d="M226 258 H262" stroke="rgba(249,244,237,0.18)" />

      {/* 5. Model */}
      <g>
        <text x="270" y="190" fontSize="10.5" fill="rgba(249,244,237,0.64)">
          Model
        </text>
        <rect x="270" y="202" width="140" height="112" fill="none" stroke="rgba(249,244,237,0.22)" />
        <g className="vz-rag__core">
          {[0, 1, 2].map((ring) => (
            <circle key={ring} cx="340" cy="250" r={10 + ring * 9} fill="none" stroke="#f4be8f" strokeOpacity={0.9 - ring * 0.28} />
          ))}
          <circle cx="340" cy="250" r="4" fill="#f4be8f" />
        </g>
        <text x="340" y="292" fontSize="10" textAnchor="middle" fill="#f9f4ed">
          Llama 30B
        </text>
        <text x="340" y="306" fontSize="9.5" textAnchor="middle" fill="rgba(249,244,237,0.64)">
          fine-tuned
        </text>
      </g>
      <path d="M410 258 H430" stroke="rgba(249,244,237,0.18)" />

      {/* 6. Answer */}
      <g>
        <text x="438" y="190" fontSize="10.5" fill="rgba(249,244,237,0.64)">
          Answer
        </text>
        <rect x="438" y="202" width="188" height="112" fill="rgba(249,244,237,0.03)" stroke="rgba(249,244,237,0.22)" />
        <text x="450" y="224" fontSize="10.5" fill="#f9f4ed">
          3 products under their
        </text>
        <text x="450" y="240" fontSize="10.5" fill="#f9f4ed">
          reorder level:
        </text>
        {[0, 1, 2].map((line) => (
          <rect
            key={line}
            className="vz-rag__line"
            style={{ animationDelay: `${line * 0.35}s` }}
            x="450"
            y={254 + line * 16}
            width={[150, 122, 138][line]}
            height="7"
            fill={line === 0 ? "#f4be8f" : "rgba(249,244,237,0.4)"}
          />
        ))}
      </g>
      <text x="16" y="352" fontSize="10.5" fill="rgba(249,244,237,0.64)">
        Answers only from the chunks it retrieved
      </text>
    </svg>
  );
}
