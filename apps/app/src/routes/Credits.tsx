import { Button, Card, Pill, Tag } from "@sketchroom/ui";
import { AppShell } from "../app/AppShell";
import { CREDIT_PACKS, PRICING_IS_PROVISIONAL, formatPrice } from "../../../../config/pricing";
import styles from "./credits.module.css";

export function Credits() {
  return (
    <AppShell>
      <div className={styles.header}>
        <div>
          <p className={styles.eyebrow}>/ Credits</p>
          <h1 className={styles.title}>Credits</h1>
        </div>
        {PRICING_IS_PROVISIONAL ? <Tag variant="status">Prices provisional</Tag> : null}
      </div>

      <div className={styles.body}>
        <Card padding="lg" className={styles.balance}>
          <div>
            <p className={styles.balanceLabel}>Balance</p>
            <p className={styles.balanceValue}>0</p>
            <p className={styles.balanceHelp}>
              Collaborator actions only. Drawing, presence and spec export never cost credits.
            </p>
          </div>
          <Pill dashed>No ledger entries</Pill>
        </Card>

        <section aria-labelledby="packs-title">
          <h2 id="packs-title" className={styles.sectionTitle}>
            Buy credits
          </h2>
          <div className={styles.packs}>
            {CREDIT_PACKS.map((pack) => (
              <Card key={pack.id} padding="lg" className={styles.pack}>
                <h3 className={styles.packName}>{pack.name}</h3>
                <p className={styles.packPrice}>{formatPrice(pack.amount)}</p>
                <p className={styles.packCredits}>{pack.credits} credits</p>
                <p className={styles.packNote}>{pack.note}</p>
                <Button disabled>Buy with Paystack</Button>
              </Card>
            ))}
          </div>
          <p className={styles.footnote}>
            Checkout opens Paystack once the backend and test keys are connected. A payment is
            only granted after it is verified with Paystack.
          </p>
        </section>

        <section aria-labelledby="ledger-title">
          <h2 id="ledger-title" className={styles.sectionTitle}>
            Ledger
          </h2>
          <Card padding="lg">
            <p className={styles.ledgerEmpty}>
              Every grant, purchase and AI charge appears here with a running balance.
            </p>
          </Card>
        </section>
      </div>
    </AppShell>
  );
}
