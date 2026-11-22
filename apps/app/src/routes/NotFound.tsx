import { Link } from "react-router-dom";
import styles from "./notfound.module.css";

export function NotFound() {
  return (
    <main className={styles.page}>
      <p className={styles.eyebrow}>/ 404</p>
      <h1 className={styles.title}>This page isn't on the plan.</h1>
      <p className={styles.help}>The link is broken or the room was removed. Nothing was deleted.</p>
      <Link to="/" className={styles.action}>
        Back to rooms
      </Link>
    </main>
  );
}
