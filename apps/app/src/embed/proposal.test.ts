import { describe, expect, it } from "vitest";
import {
  isProposalAction,
  parseSiteMessage,
  reduceProposal,
  statusMessage,
} from "./proposal";

describe("landing live-demo proposal protocol", () => {
  it("accepts only while open", () => {
    expect(reduceProposal("open", "accept")).toBe("accepted");
    expect(reduceProposal("accepted", "accept")).toBe("accepted");
    expect(reduceProposal("dismissed", "accept")).toBe("dismissed");
  });

  it("dismisses only while open", () => {
    expect(reduceProposal("open", "dismiss")).toBe("dismissed");
    expect(reduceProposal("dismissed", "dismiss")).toBe("dismissed");
    expect(reduceProposal("accepted", "dismiss")).toBe("accepted");
  });

  it("resets back to open from any state", () => {
    expect(reduceProposal("accepted", "reset")).toBe("open");
    expect(reduceProposal("dismissed", "reset")).toBe("open");
    expect(reduceProposal("open", "reset")).toBe("open");
  });

  it("parses only messages from the landing with valid actions", () => {
    expect(parseSiteMessage({ source: "sketchroom-site", type: "proposal", action: "accept" })).toEqual({
      source: "sketchroom-site",
      type: "proposal",
      action: "accept",
    });
    expect(parseSiteMessage({ source: "sketchroom-site", type: "release" })).toEqual({
      source: "sketchroom-site",
      type: "release",
    });
    expect(parseSiteMessage({ source: "sketchroom-site", type: "proposal", action: "delete" })).toBeNull();
    expect(parseSiteMessage({ source: "someone-else", type: "proposal", action: "accept" })).toBeNull();
    expect(parseSiteMessage(null)).toBeNull();
    expect(parseSiteMessage("accept")).toBeNull();
  });

  it("recognises actions and builds status messages", () => {
    expect(isProposalAction("accept")).toBe(true);
    expect(isProposalAction("reset")).toBe(true);
    expect(isProposalAction("dismiss-all")).toBe(false);
    expect(statusMessage("accepted")).toEqual({
      source: "sketchroom-embed",
      type: "status",
      status: "accepted",
    });
  });
});
