/**
 * Proposal protocol for the landing's embedded live demo.
 *
 * Pure state machine: the landing sends `accept`, `dismiss` or `reset`; the
 * canvas reports the resulting status back so the landing footer never claims
 * something the canvas did not do. Kept free of DOM and engine imports so it
 * runs in node tests.
 */

export type DemoStatus = "open" | "accepted" | "dismissed";
export type ProposalAction = "accept" | "dismiss" | "reset";

export type SiteMessage =
  | { source: "sketchroom-site"; type: "proposal"; action: ProposalAction }
  | { source: "sketchroom-site"; type: "release" };

export type EmbedStatusMessage = {
  source: "sketchroom-embed";
  type: "status";
  status: DemoStatus;
};

export function isProposalAction(value: unknown): value is ProposalAction {
  return value === "accept" || value === "dismiss" || value === "reset";
}

/** Only the open state can be accepted or dismissed; reset always returns to open. */
export function reduceProposal(status: DemoStatus, action: ProposalAction): DemoStatus {
  if (action === "reset") return "open";
  if (status !== "open") return status;
  return action === "accept" ? "accepted" : "dismissed";
}

export function parseSiteMessage(data: unknown): SiteMessage | null {
  if (typeof data !== "object" || data === null) return null;
  const message = data as Record<string, unknown>;
  if (message.source !== "sketchroom-site") return null;
  if (message.type === "release") return { source: "sketchroom-site", type: "release" };
  if (message.type === "proposal" && isProposalAction(message.action)) {
    return { source: "sketchroom-site", type: "proposal", action: message.action };
  }
  return null;
}

export function statusMessage(status: DemoStatus): EmbedStatusMessage {
  return { source: "sketchroom-embed", type: "status", status };
}
