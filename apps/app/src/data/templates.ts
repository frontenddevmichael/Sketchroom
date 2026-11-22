/**
 * Starter rooms (docs/06 "Templates"). Names and summaries are product copy;
 * the seed element sets arrive with B3 typed blocks.
 */
export type Template = {
  id: "web-app" | "saas-billing" | "mobile-api" | "blank";
  name: string;
  summary: string;
};

export const TEMPLATES: readonly Template[] = [
  {
    id: "web-app",
    name: "Web app architecture",
    summary: "Browser client, room API, database and a compile queue.",
  },
  {
    id: "saas-billing",
    name: "SaaS with billing",
    summary: "Accounts, subscription state, payment provider and receipts.",
  },
  {
    id: "mobile-api",
    name: "Mobile app + API",
    summary: "App shell, auth service, sync API and push notifications.",
  },
  {
    id: "blank",
    name: "Blank room",
    summary: "Start from an empty canvas.",
  },
];
