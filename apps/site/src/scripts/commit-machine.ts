/**
 * The state the demo on the landing page shows. Pure, so the rules of the
 * commit moment (nothing is committed twice, a rejection changes no structure)
 * are tested instead of asserted in the page copy.
 */
export type DemoStatus = "proposed" | "committed" | "dismissed";

export type DemoState = {
  status: DemoStatus;
  proposals: number;
  lastAction: "none" | "accept" | "reject" | "propose";
};

export const initialDemo: DemoState = {
  status: "proposed",
  proposals: 1,
  lastAction: "none",
};

export function accept(state: DemoState): DemoState {
  if (state.status !== "proposed") return state;
  return { ...state, status: "committed", lastAction: "accept" };
}

export function reject(state: DemoState): DemoState {
  if (state.status !== "proposed") return state;
  return { ...state, status: "dismissed", lastAction: "reject" };
}

export function propose(state: DemoState): DemoState {
  if (state.status === "proposed") return state;
  return { status: "proposed", proposals: state.proposals + 1, lastAction: "propose" };
}
