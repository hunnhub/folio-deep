/**
 * The ERP in miniature: a purchase request travelling the approval
 * chain the ERP enforces, with the AI engine's check surfacing on the way.
 * The still frame (server render, reduced motion, off screen) stops at the
 * finance step with the AI note showing, which is the part worth seeing.
 * Motion is CSS only (app/folio.css, `.vz-flow`), switched on by the
 * instrument's data-live.
 */

const modules = ["HR", "Payroll", "Procurement", "Documents", "CRM", "Reports"];
const steps = [
  { x: 214, label: "Requested" },
  { x: 346, label: "Manager" },
  { x: 478, label: "Finance" },
  { x: 604, label: "Approved" },
];

export function WorkflowVisual() {
  return (
    <svg
      viewBox="0 0 640 380"
      className="vz-flow"
      style={{ fontFamily: "var(--font-body)", fontVariantNumeric: "tabular-nums" }}
      aria-hidden="true"
    >
      {/* Module rail */}
      <g fontSize="10">
        <text x="16" y="34" fill="rgba(249,244,237,0.64)">
          Modules
        </text>
        {modules.map((name, i) => {
          const y = 62 + i * 34;
          const active = name === "Procurement";
          return (
            <g key={name}>
              {active && (
                <>
                  <rect x="12" y={y - 17} width="138" height="26" fill="rgba(244,190,143,0.14)" />
                  <rect x="12" y={y - 17} width="2" height="26" fill="#f4be8f" />
                </>
              )}
              <rect
                x="24"
                y={y - 9}
                width="9"
                height="9"
                fill="none"
                stroke={active ? "#f4be8f" : "rgba(249,244,237,0.35)"}
              />
              <text x="42" y={y} fill={active ? "#f9f4ed" : "rgba(249,244,237,0.55)"}>
                {name}
              </text>
            </g>
          );
        })}
      </g>
      <line x1="164" x2="164" y1="14" y2="366" stroke="rgba(249,244,237,0.08)" />

      {/* Request header */}
      <g fontSize="10">
        <text x="186" y="34" fill="rgba(249,244,237,0.64)">
          Purchase request PR-2041
        </text>
        <g className="vz-flow__status">
          <rect x="534" y="20" width="90" height="20" fill="none" stroke="rgba(249,244,237,0.3)" />
          <text className="vz-flow__pending" x="579" y="34" textAnchor="middle" fill="#f9f4ed">
            Pending
          </text>
          <text className="vz-flow__approved" x="579" y="34" textAnchor="middle" fill="#f4be8f">
            Approved
          </text>
        </g>
      </g>
      <text x="186" y="74" fontSize="21" fill="#f9f4ed" fontWeight="600">
        Field laptops, 12 units
      </text>
      <text x="186" y="98" fontSize="10.5" fill="rgba(249,244,237,0.5)">
        Operations team, cost centre 4410, two quotes attached
      </text>

      {/* Approval chain */}
      <line x1={steps[0].x} x2={steps[3].x} y1="170" y2="170" stroke="rgba(249,244,237,0.16)" strokeWidth="2" />
      <line
        className="vz-flow__progress"
        x1={steps[0].x}
        x2={steps[3].x}
        y1="170"
        y2="170"
        stroke="#f4be8f"
        strokeWidth="2"
        pathLength="100"
        strokeDasharray="100"
      />
      {steps.map((step, i) => (
        <g key={step.label} className={`vz-flow__node vz-flow__node--${i}`}>
          <circle cx={step.x} cy="170" r="9" fill="#081a2e" stroke="rgba(249,244,237,0.4)" strokeWidth="1.5" />
          <circle className="vz-flow__dot" cx={step.x} cy="170" r="5" fill="#f4be8f" />
          <text x={step.x} y="200" fontSize="10.5" textAnchor="middle" fill="rgba(249,244,237,0.6)">
            {step.label}
          </text>
        </g>
      ))}

      {/* The AI engine's note */}
      <g className="vz-flow__ai">
        <rect x="186" y="236" width="440" height="78" fill="rgba(244,190,143,0.08)" stroke="rgba(244,190,143,0.5)" />
        <rect x="198" y="250" width="26" height="16" fill="#f4be8f" />
        <text x="211" y="262" fontSize="10.5" textAnchor="middle" fill="#081a2e" fontWeight="700">
          AI
        </text>
        <text x="234" y="262" fontSize="10.5" fill="#f9f4ed">
          Unit price above the last three orders.
        </text>
        <text x="234" y="282" fontSize="10.5" fill="rgba(249,244,237,0.6)">
          Suggest: ask the second vendor for a quote.
        </text>
        <text x="234" y="300" fontSize="10.5" fill="rgba(244,190,143,0.9)">
          Checked against spend history
        </text>
      </g>

      {/* Stamp */}
      <g className="vz-flow__stamp" transform="translate(520 350) rotate(-8)">
        <rect x="-70" y="-22" width="140" height="34" fill="none" stroke="#f4be8f" strokeWidth="2" />
        <text x="0" y="1" fontSize="15" textAnchor="middle" fill="#f4be8f" fontWeight="700">
          Approved
        </text>
      </g>
      <text x="186" y="352" fontSize="10.5" fill="rgba(249,244,237,0.64)">
        Four steps, by role, every one logged
      </text>
    </svg>
  );
}
