import type { SVGProps } from "react";

/* Custom icons: 24 grid, 1.5 stroke, round caps and joins, matching Lucide's optical weight. */
type IconProps = SVGProps<SVGSVGElement> & { size?: number };

function base({ size = 20, ...rest }: IconProps) {
  return {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.5,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
    ...rest,
  };
}

/** Dashed square settling into a solid one: accepted / committed. */
export function CommitIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <rect x="3.5" y="3.5" width="10" height="10" rx="1.5" strokeDasharray="2.5 2.5" />
      <rect x="10" y="10" width="10.5" height="10.5" rx="1.5" fill="currentColor" stroke="none" />
    </svg>
  );
}

/** A dashed square, alone: proposed, not yet real. */
export function ProposedIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <rect x="4.5" y="4.5" width="15" height="15" rx="2" strokeDasharray="3 3" />
    </svg>
  );
}

/** Dot with arcs: someone is live here. */
export function CollaboratorIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="8" cy="16" r="2.5" fill="currentColor" stroke="none" />
      <path d="M7 11.5a6 6 0 0 1 5.5 5.5" />
      <path d="M6 7a10.5 10.5 0 0 1 11 11" />
    </svg>
  );
}

/** Three concentric signal arcs. */
export function ArcsIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M5 19a2 2 0 0 1 2-2" />
      <path d="M5 15a6 6 0 0 1 6 6" />
      <path d="M5 11a10 10 0 0 1 10 10" />
    </svg>
  );
}
