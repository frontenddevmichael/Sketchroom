/* The footer prints the brief. These are the same compiled lines the compiler
   section shows above, grouped by the document's own headings so the print run
   reads in order across the columns. Nothing here is authored for the footer. */

export type BriefColumn = { head: string; lines: string[] };

export const BRIEF_COLUMNS: BriefColumn[] = [
  {
    head: "## Services",
    lines: ["- gateway — routes requests", "- billing api — charges cards"],
  },
  {
    head: "## Data",
    lines: ["- postgres — the ledger"],
  },
  {
    head: "## Tasks",
    lines: [
      "1. Route retries from gateway to billing api",
      "2. Store every charge in postgres",
    ],
  },
];
