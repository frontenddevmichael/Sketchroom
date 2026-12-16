import { describe, expect, it } from "vitest";
import { accept, initialDemo, propose, reject } from "./commit-machine";

describe("landing commit demo", () => {
  it("starts with one dashed proposal", () => {
    expect(initialDemo.status).toBe("proposed");
    expect(initialDemo.proposals).toBe(1);
  });

  it("commits a proposal once", () => {
    const committed = accept(initialDemo);
    expect(committed.status).toBe("committed");
    expect(committed.lastAction).toBe("accept");
    expect(accept(committed)).toBe(committed);
  });

  it("rejects without changing structure", () => {
    const dismissed = reject(initialDemo);
    expect(dismissed.status).toBe("dismissed");
    expect(dismissed.lastAction).toBe("reject");
    expect(reject(dismissed)).toBe(dismissed);
  });

  it("can propose again after a decision", () => {
    const again = propose(accept(initialDemo));
    expect(again.status).toBe("proposed");
    expect(again.proposals).toBe(2);
    expect(propose(again)).toBe(again);
  });
});
