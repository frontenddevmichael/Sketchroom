/* The skyline is a diagram standing up: one tower per block type, one floor
   per rule, standing on the sheet's ground line. Crowns and antennas break the
   silhouette so a row of blocks reads as a city, not a chart.

   w / h are unitless: w divides the row's width, h multiplies the row's height
   unit. tier decides which composition keeps the tower (1 always, 2 from 48rem,
   3 from 64rem). The row stays full bleed at every width; the tallest tower and
   the sky above it are budgeted so the footer still ends inside one screen. */

export type Tower = {
  key: string;
  tag: string;
  w: number;
  h: number;
  floors: number;
  tier: 1 | 2 | 3;
  crown?: { w: number; h: number; align: "start" | "end" };
  antenna?: boolean;
  decided?: boolean;
  presence?: boolean;
  drift?: string;
};

export const TOWERS: Tower[] = [
  { key: "external", tag: "External", w: 6, h: 8, floors: 3, tier: 2 },
  {
    key: "screen",
    tag: "Screen",
    w: 14,
    h: 9,
    floors: 3,
    tier: 1,
    crown: { w: 0.4, h: 2, align: "end" },
  },
  { key: "api", tag: "API", w: 5, h: 14, floors: 5, tier: 1, antenna: true, presence: true, drift: "0s" },
  { key: "queue", tag: "Queue", w: 4, h: 6, floors: 2, tier: 3 },
  {
    key: "database",
    tag: "Database",
    w: 9,
    h: 17,
    floors: 6,
    tier: 1,
    crown: { w: 0.55, h: 3, align: "start" },
    decided: true,
  },
  {
    key: "service",
    tag: "Service",
    w: 11,
    h: 12,
    floors: 4,
    tier: 2,
    crown: { w: 0.3, h: 2.5, align: "start" },
  },
  { key: "external-2", tag: "External", w: 5, h: 10, floors: 3, tier: 3, antenna: true },
  {
    key: "service-2",
    tag: "Service",
    w: 6,
    h: 15,
    floors: 5,
    tier: 1,
    crown: { w: 0.45, h: 2.5, align: "end" },
    antenna: true,
    presence: true,
    drift: "1.1s",
  },
  {
    key: "screen-2",
    tag: "Screen",
    w: 8,
    h: 7,
    floors: 2,
    tier: 2,
    crown: { w: 0.5, h: 2, align: "end" },
  },
  { key: "api-2", tag: "API", w: 5, h: 11, floors: 4, tier: 3 },
];

export const LOOP_SECONDS = 14;

/* Caption beats, in the same order and proportions as the scene keyframes.
   The words name the actor as well as the state, so the scene has a subject. */
export const BEATS = [
  { word: "Copilot proposes", at: 0 },
  { word: "You commit", at: 24 },
  { word: "Decided", at: 50 },
  { word: "Reopened", at: 84 },
] as const;
