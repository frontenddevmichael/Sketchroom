import type { BlockType, Relation, SrElement } from "@sketchroom/spec";

/**
 * The landing page compiles this scene at build time with the same compiler the
 * app ships. It is a sample plan, not a screenshot: every line in the plate on
 * the page comes out of `compile()`.
 */
type Status = "committed" | "proposed";

function block(
  id: string,
  type: BlockType,
  name: string,
  responsibility: string,
  status: Status = "committed",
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
        ...(status === "proposed" ? { proposalId: "p-fraud" } : {}),
      },
    },
  };
}

function connector(
  id: string,
  start: string,
  end: string,
  rel: Relation,
  status: Status = "committed",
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
        ...(status === "proposed" ? { proposalId: "p-fraud" } : {}),
      },
    },
  };
}

export const sampleScene: SrElement[] = [
  block("b-web", "screen", "Web app", "Renders checkout and plan states."),
  block("b-api", "api", "Checkout API", "Validates the cart and owns pricing rules."),
  block("b-db", "database", "Postgres", "Orders, credits and the append-only ledger."),
  block("b-queue", "queue", "Billing jobs", "Retries payment events off the request path."),
  block("b-pay", "external", "Paystack", "Card charges and settlement webhooks."),
  block("b-fraud", "external", "Fraud check", "Scores payments before a charge.", "proposed"),

  connector("c-1", "b-web", "b-api", "calls"),
  connector("c-2", "b-api", "b-db", "reads"),
  connector("c-3", "b-api", "b-db", "writes"),
  connector("c-4", "b-api", "b-queue", "emits"),
  connector("c-5", "b-queue", "b-pay", "calls"),
  connector("c-6", "b-api", "b-fraud", "calls", "proposed"),
];
