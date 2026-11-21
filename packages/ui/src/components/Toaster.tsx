import { Toaster as SonnerToaster } from "sonner";
import styles from "./toast.module.css";

/** Bottom-centre, solid, one line plus an action, 4 seconds. */
export function Toaster() {
  return (
    <SonnerToaster
      position="bottom-center"
      duration={4000}
      className={styles.toaster}
      toastOptions={{
        unstyled: true,
        classNames: {
          toast: styles.toast,
          description: styles.description,
          actionButton: styles.action,
          cancelButton: styles.cancel,
          icon: styles.icon,
        },
      }}
    />
  );
}
