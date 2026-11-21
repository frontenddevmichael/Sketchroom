import type { SrElement } from "./schema";

function block(
  id: string,
  type: "service" | "database" | "screen" | "api" | "queue" | "external",
  name: string,
  responsibility?: string,
  status: "committed" | "proposed" = "committed",
): SrElement {
  return {
    id,
    customData: {
      sr: {
        v: 1,
        kind: "block",
        type,
        name,
        responsibility,
        status,
        ...(status === "proposed" ? { proposalId: "p-fixture" } : {}),
      },
    },
  };
}

function connector(
  id: string,
  start: string,
  end: string,
  rel: "calls" | "reads" | "writes" | "emits" | "depends",
  status: "committed" | "proposed" = "committed",
): SrElement {
  return {
    id,
    start,
    end,
    customData: {
      sr: {
        v: 1,
        kind: "connector",
        rel,
        name: rel,
        status,
        ...(status === "proposed" ? { proposalId: "p-fixture" } : {}),
      },
    },
  };
}

function note(id: string, text: string, status: "committed" | "proposed" = "committed"): SrElement {
  return {
    id,
    customData: {
      sr: {
        v: 1,
        kind: "note",
        name: text,
        status,
        ...(status === "proposed" ? { proposalId: "p-fixture" } : {}),
      },
    },
  };
}

export const tinyRoom: SrElement[] = [
  block("b-web", "screen", "Dashboard", "Shows the plan and its status."),
  block("b-api", "service", "API", "Serves the dashboard."),
  connector("c-1", "b-web", "b-api", "calls"),
];

export const saasRoom: SrElement[] = [
  block("b-app", "screen", "App shell", "Navigation and workspace switcher."),
  block("b-billing", "screen", "Billing", "Shows credits and packs."),
  block("b-api", "api", "Public API", "REST endpoints for the web app."),
  block("b-auth", "service", "Auth", "Sessions and provider callbacks."),
  block("b-db", "database", "Postgres", "Accounts, rooms and credits."),
  block("b-queue", "queue", "Jobs", "Webhook and email work."),
  block("b-pay", "external", "Paystack", "Payments and verification."),
  connector("c-1", "b-app", "b-api", "calls"),
  connector("c-2", "b-billing", "b-api", "calls"),
  connector("c-3", "b-api", "b-auth", "calls"),
  connector("c-4", "b-api", "b-db", "reads"),
  connector("c-5", "b-api", "b-db", "writes"),
  connector("c-6", "b-api", "b-queue", "emits"),
  connector("c-7", "b-api", "b-pay", "calls"),
  note("n-1", "A user can buy credits without leaving the app."),
  note("n-2", "A failed charge never grants credits."),
  block("b-report", "service", "Reporting", undefined, "proposed"),
  connector("c-8", "b-api", "b-report", "calls", "proposed"),
];

export const messyRoom: SrElement[] = [
  block("m-1", "service", "Billing"),
  block("m-2", "service", "Billing", "Duplicate name."),
  { id: "m-3", customData: { sr: { v: 1, kind: "block", type: "service", status: "committed" } } },
  block("m-4", "database", "Ledger", "Append-only credit ledger."),
  connector("m-5", "m-1", "m-404", "writes"),
  { id: "m-6", isDeleted: true, customData: { sr: { v: 1, kind: "block", type: "service", name: "Gone", status: "committed" } } },
  note("m-7", "   "),
  { id: "m-8", customData: { sr: { v: 2, kind: "block", type: "service", name: "Bad version", status: "committed" } } },
  block("m-9", "api", "Gateway", "Terminates TLS."),
  connector("m-10", "m-9", "m-4", "reads"),
];
