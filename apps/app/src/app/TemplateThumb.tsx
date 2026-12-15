/**
 * Miniature labeled diagrams for template tiles/cards: tiny typed blocks
 * joined by connectors, drawn in the canvas grammar (solid = committed,
 * dashed = proposed). Monochrome by system; text uses the UI sans.
 */
export function TemplateThumb({ id }: { id: string }) {
  const common = {
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.5,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
  };
  const label = {
    fill: "currentColor",
    stroke: "none",
    textAnchor: "middle" as const,
    style: { fontFamily: "var(--font-sans)", fontSize: 7, fontWeight: 500 },
  };

  if (id === "blank") {
    return (
      <svg viewBox="0 0 160 96" {...common}>
        <rect x="55" y="28" width="50" height="40" rx="6" strokeDasharray="3 4" opacity=".7" />
        <circle cx="80" cy="48" r="3" fill="currentColor" stroke="none" />
      </svg>
    );
  }
  if (id === "saas") {
    return (
      <svg viewBox="0 0 160 96" {...common}>
        <rect x="8" y="14" width="34" height="20" rx="4" />
        <rect x="63" y="14" width="34" height="20" rx="4" />
        <rect x="108" y="14" width="34" height="20" rx="4" strokeDasharray="3 3" opacity=".75" />
        <rect x="63" y="58" width="34" height="20" rx="4" />
        <rect x="108" y="58" width="34" height="20" rx="4" />
        <path d="M42 24h21M97 24h11M80 34v24M97 68h11" opacity=".8" />
        <text x="25" y="27" {...label}>Web</text>
        <text x="80" y="27" {...label}>API</text>
        <text x="125" y="27" {...label}>Core</text>
        <text x="80" y="71" {...label}>Jobs</text>
        <text x="125" y="71" {...label}>Pay</text>
      </svg>
    );
  }
  if (id === "mobile") {
    return (
      <svg viewBox="0 0 160 96" {...common}>
        <rect x="16" y="14" width="28" height="68" rx="5" />
        <path d="M25 74h10" opacity=".7" />
        <rect x="64" y="16" width="38" height="16" rx="3" />
        <rect x="64" y="40" width="38" height="16" rx="3" />
        <rect x="64" y="64" width="38" height="16" rx="3" strokeDasharray="3 3" opacity=".75" />
        <path d="M44 24h20M44 48h20M44 72h20" opacity=".8" />
        <text x="83" y="27" {...label}>API</text>
        <text x="83" y="51" {...label}>Core</text>
        <text x="83" y="75" {...label}>DB</text>
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 160 96" {...common}>
      <rect x="6" y="38" width="30" height="20" rx="4" />
      <rect x="50" y="38" width="30" height="20" rx="4" />
      <rect x="94" y="38" width="30" height="20" rx="4" />
      <rect x="50" y="12" width="30" height="14" rx="3" strokeDasharray="3 3" opacity=".6" />
      <path d="M36 48h14M80 48h14M65 38V26" opacity=".8" />
      <text x="21" y="51" {...label}>Web</text>
      <text x="65" y="51" {...label}>API</text>
      <text x="109" y="51" {...label}>Core</text>
      <text x="65" y="22" {...label} opacity=".65">Auth</text>
    </svg>
  );
}
