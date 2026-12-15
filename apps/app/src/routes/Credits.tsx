import { useQuery } from "convex/react";
import type { CSSProperties, ReactNode } from "react";
import { Coins, Layers, Rocket } from "lucide-react";
import { Button, Card, CreditMeter, IconTile, Pill, ProposedIcon, Skeleton, Tag } from "@sketchroom/ui";
import { api } from "../../../../convex/_generated/api";
import {
  CREDIT_PACKS,
  CURRENCY,
  PRICING_IS_PROVISIONAL,
  formatPrice,
} from "../../../../config/pricing";
import { AppShell } from "../app/AppShell";
import styles from "./credits.module.css";

const PACK_ICONS: Record<string, ReactNode> = {
  starter: <Coins size={20} strokeWidth={1.5} aria-hidden="true" />,
  studio: <Layers size={20} strokeWidth={1.5} aria-hidden="true" />,
  scale: <Rocket size={20} strokeWidth={1.5} aria-hidden="true" />,
};

const KIND_LABEL: Record<string, string> = {
  grant: "Grant",
  purchase: "Purchase",
  reserve: "Collaborator",
  refund: "Refund",
  adjust: "Adjustment",
};

const dateFmt = new Intl.DateTimeFormat("en-NG", {
  month: "short",
  day: "numeric",
  year: "numeric",
});

export function Credits() {
  const balance = useQuery(api.credits.balance, {});
  const ledger = useQuery(api.credits.ledger, { limit: 100 });

  // Balance after each entry, newest first: walk the delta chain backwards
  // from the current balance over the fetched window.
  const runningBalances = (() => {
    if (balance === undefined || ledger === undefined) return [] as number[];
    let running = balance;
    return ledger.map((entry) => {
      const after = running;
      running -= entry.delta;
      return after;
    });
  })();

  return (
    <AppShell>
      <div className={styles.page}>
        <div className={styles.inner}>
          <header className={`sr-rise ${styles.header}`}>
            <div>
              <p className={styles.eyebrow}>/ Credits</p>
              <h1 className={styles.title}>Credits</h1>
            </div>
            {PRICING_IS_PROVISIONAL ? <Tag variant="status">Prices provisional</Tag> : null}
          </header>

          <Card
            padding="lg"
            className={`sr-rise ${styles.balance}`}
            style={{ "--rise-delay": "70ms" } as CSSProperties}
          >
            <div>
              <p className={styles.balanceLabel}>Balance</p>
              <p className={styles.balanceValue}>
                {balance === undefined ? "–" : balance.toLocaleString("en-NG")}
                <span className={styles.balanceUnit}> credits</span>
              </p>
              <p className={styles.balanceHelp}>
                Collaborator actions only. Drawing, presence and spec export never cost credits.
              </p>
            </div>
            <div className={styles.balanceAside}>
              {balance !== undefined ? <CreditMeter balance={balance} /> : null}
              {ledger === undefined ? null : ledger.length === 0 ? (
                <Pill dashed>No ledger entries</Pill>
              ) : (
                <Pill>{ledger.length} entries</Pill>
              )}
            </div>
          </Card>

          <section
            className={`sr-rise ${styles.section}`}
            style={{ "--rise-delay": "140ms" } as CSSProperties}
            aria-labelledby="packs-title"
          >
            <div className={styles.sectionHead}>
              <h2 id="packs-title" className={styles.sectionTitle}>
                Buy credits
              </h2>
              <span className={styles.mono}>{CURRENCY} · via Paystack</span>
            </div>
            <div className={styles.packs}>
              {CREDIT_PACKS.map((pack, index) => (
                <Card
                  key={pack.id}
                  padding="lg"
                  className={`sr-rise ${styles.pack}`}
                  style={{ "--rise-delay": `${140 + index * 70}ms` } as CSSProperties}
                >
                  <IconTile icon={PACK_ICONS[pack.id] ?? PACK_ICONS.starter} tone="ink" />
                  <h3 className={styles.packName}>{pack.name}</h3>
                  <p className={styles.packCredits}>
                    {pack.credits.toLocaleString("en-NG")}
                    <span className={styles.packCreditsUnit}> credits</span>
                  </p>
                  <p className={styles.packPrice}>{formatPrice(pack.amount)}</p>
                  <p className={styles.packPerCredit}>
                    {formatPrice(Math.round(pack.amount / pack.credits))} per credit
                  </p>
                  <p className={styles.packNote}>{pack.note}</p>
                  <Button disabled aria-describedby="credits-footnote">
                    Buy with Paystack
                  </Button>
                </Card>
              ))}
            </div>
            <p id="credits-footnote" className={styles.footnote}>
              Checkout opens Paystack once the backend and test keys are connected. A payment is
              only granted after it is verified with Paystack.
            </p>
          </section>

          <section
            className={`sr-rise ${styles.section}`}
            style={{ "--rise-delay": "210ms" } as CSSProperties}
            aria-labelledby="ledger-title"
          >
            <div className={styles.sectionHead}>
              <h2 id="ledger-title" className={styles.sectionTitle}>
                Ledger
              </h2>
              <span className={styles.mono}>Append-only</span>
            </div>
            <Card padding="md">
              {ledger === undefined ? (
                <div className={styles.ledgerLoading} role="status" aria-label="Loading ledger">
                  <Skeleton variant="line" width="90%" />
                  <Skeleton variant="line" width="75%" />
                  <Skeleton variant="line" width="82%" />
                </div>
              ) : ledger.length === 0 ? (
                <div className={styles.ledgerEmpty} role="status">
                  <ProposedIcon size={36} aria-hidden="true" />
                  <p className={styles.ledgerEmptyText}>
                    Every grant, purchase and AI charge appears here with a running balance.
                  </p>
                </div>
              ) : (
                <>
                  <div className={styles.ledgerHead} aria-hidden="true">
                    <span>Date</span>
                    <span>Kind</span>
                    <span>Detail</span>
                    <span className={styles.numeric}>Change</span>
                    <span className={styles.numeric}>Balance</span>
                  </div>
                  <div className={styles.ledgerRows}>
                    {ledger.map((entry, index) => (
                      <div key={entry.id} className={styles.ledgerRow}>
                        <span className={styles.colDate}>{dateFmt.format(entry.createdAt)}</span>
                        <span className={styles.colKind}>{KIND_LABEL[entry.kind] ?? entry.kind}</span>
                        <span className={styles.colDetail}>{entry.reason}</span>
                        <span
                          className={`${styles.numeric} ${entry.delta < 0 ? styles.negative : styles.positive}`}
                        >
                          {entry.delta > 0 ? `+${entry.delta}` : entry.delta}
                        </span>
                        <span className={`${styles.numeric} ${styles.colBalance}`}>
                          {runningBalances[index]}
                        </span>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </Card>
          </section>
        </div>
      </div>
    </AppShell>
  );
}
