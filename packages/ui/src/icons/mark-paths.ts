/* The locked logo mark, verbatim from design/logo/mark.svg.
   A test in packages/ui/src/logo.test.ts fails if these differ from that file. */
export type MarkPath = { d: string; dash?: boolean };

export const MARK_PATHS: MarkPath[] = [
  { d: "M32 6 L49.32 16 L49.32 36 L32 46 L14.68 36" },
  { d: "M32 6 L14.68 16" },
  { d: "M14.68 16 L32 26 L49.32 16" },
  { d: "M32 26 L32 46" },
  { d: "M14.68 16 L14.68 36", dash: true },
];

export const MARK_DOT = { cx: 14.68, cy: 36, r: 3.1 } as const;
