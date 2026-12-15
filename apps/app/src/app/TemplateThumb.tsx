/** Miniature block diagrams for template tiles/rows (monochrome by system). */
export function TemplateThumb({ id }: { id: string }) {
  const common = {
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.5,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
  };
  if (id === "saas") {
    return (
      <svg viewBox="0 0 120 72" {...common}>
        <rect x="6" y="10" width="24" height="14" rx="3" />
        <rect x="48" y="10" width="24" height="14" rx="3" />
        <rect x="90" y="10" width="24" height="14" rx="3" />
        <rect x="48" y="48" width="24" height="14" rx="3" strokeDasharray="3 3" />
        <rect x="90" y="48" width="24" height="14" rx="3" />
        <path d="M30 17h18M72 17h18M60 24v24M72 55h18" />
      </svg>
    );
  }
  if (id === "mobile") {
    return (
      <svg viewBox="0 0 120 72" {...common}>
        <rect x="10" y="12" width="20" height="48" rx="4" />
        <path d="M17 54h6" />
        <rect x="48" y="14" width="30" height="12" rx="3" />
        <rect x="48" y="32" width="30" height="12" rx="3" />
        <rect x="48" y="50" width="30" height="12" rx="3" strokeDasharray="3 3" />
        <path d="M30 20h18M30 38h18M30 56h18" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 120 72" {...common}>
      <rect x="6" y="28" width="24" height="16" rx="3" />
      <rect x="44" y="28" width="24" height="16" rx="3" />
      <rect x="82" y="28" width="24" height="16" rx="3" />
      <rect x="44" y="8" width="24" height="12" rx="3" strokeDasharray="3 3" opacity=".6" />
      <path d="M30 36h14M68 36h14M56 28V20" opacity=".8" />
    </svg>
  );
}
