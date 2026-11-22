/**
 * Owner-set money. Nothing here is final: every amount is TODO_OWNER until the
 * owner signs off (docs/06 "Money"). The landing page and credits UI read these
 * values; never hardcode a price in a component.
 *
 * Amounts are in the smallest currency unit (kobo for NGN).
 */
export const CURRENCY = "NGN";
export const PRICING_IS_PROVISIONAL = true; // TODO_OWNER: flip when prices are signed off

/** Credits charged per collaborator action, shown before every run. */
export const CREDIT_COSTS = {
  build: 60, // TODO_OWNER
  prompt: 20, // TODO_OWNER
  review: 15, // TODO_OWNER
} as const;

export type CreditPack = {
  id: string;
  name: string;
  credits: number;
  amount: number;
  /** Shown under the pack name on the landing page and Credits page. */
  note: string;
};

export const CREDIT_PACKS: readonly CreditPack[] = [
  { id: "starter", name: "Starter", credits: 300, amount: 750000, note: "A few sessions of planning." }, // TODO_OWNER
  { id: "studio", name: "Studio", credits: 900, amount: 2000000, note: "For a team shipping weekly." }, // TODO_OWNER
  { id: "scale", name: "Scale", credits: 2400, amount: 5000000, note: "For a full build cycle." }, // TODO_OWNER
];

/** Free grant on signup and the monthly floor top-up (credits). */
export const FREE_CREDITS = 120; // TODO_OWNER

/** Formats kobo as a display price, e.g. 750000 -> "₦7,500". */
export function formatPrice(amount: number): string {
  const value = new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: CURRENCY,
    maximumFractionDigits: 0,
  }).format(amount / 100);
  return value;
}
