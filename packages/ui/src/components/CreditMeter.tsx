import styles from "./creditmeter.module.css";

export type CreditMeterProps = {
  balance: number;
  /** Balance at or below this shows the low state. */
  lowAt?: number;
  onClick?: () => void;
};

export function CreditMeter({ balance, lowAt = 20, onClick }: CreditMeterProps) {
  const low = balance <= lowAt;
  const content = (
    <>
      <svg viewBox="0 0 16 16" aria-hidden="true" className={styles.icon} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
        <rect x="1.5" y="3.5" width="13" height="9" rx="1.5" />
        <path d="M1.5 6.5h13" />
      </svg>
      <span className={styles.count}>{balance}</span>
      <span className={styles.unit}>credits</span>
    </>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={[styles.meter, low ? styles.low : ""].join(" ")}
        aria-label={`${balance} credits${low ? ", low balance" : ""}. Open credits.`}
      >
        {content}
      </button>
    );
  }

  return (
    <span className={[styles.meter, low ? styles.low : ""].join(" ")} aria-label={`${balance} credits`}>
      {content}
    </span>
  );
}
