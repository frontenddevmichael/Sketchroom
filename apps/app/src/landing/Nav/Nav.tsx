import { Button, Logo } from "@sketchroom/ui";
import { ChevronDown, Menu } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ThemeToggle } from "../../app/ThemeToggle";
import styles from "./Nav.module.css";

/** Where "Start sketching" goes. One string, used by the nav and the hero. */
export const START_PATH = "/signin?mode=create&next=%2F";

const SECTIONS = [
  { id: "canvas", number: "001", label: "Canvas" },
  { id: "method", number: "002", label: "Process" },
  { id: "compiler", number: "003", label: "Compiler" },
  { id: "commit", number: "004", label: "Commit" },
] as const;

const PAGES = [
  { id: "questions", number: "005", label: "Questions" },
  { id: null, number: null, label: "Pricing", href: "/credits" },
  { id: null, number: null, label: "Sign in", href: "/signin?next=%2F" },
] as const;

const FOCUSABLE = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * The site masthead.
 *
 * Left: the wordmark, linked home. Centre: the sheet's sections, with the
 * current one marked. Right: theme, sign in, and the black pill.
 *
 * Logic it owns end to end: transparent at the top and frosted once the page
 * scrolls; a Pages disclosure that closes on Escape, on an outside pointer and
 * on choosing an item; an Index sheet under 72rem with a focus trap, scroll
 * lock, Escape and focus restore; and a scrollspy that keeps `aria-current`
 * on the section in view.
 */
export function Nav() {
  const navigate = useNavigate();
  const [scrolled, setScrolled] = useState(false);
  const [pagesOpen, setPagesOpen] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [active, setActive] = useState<string | null>(null);
  const pagesRef = useRef<HTMLDivElement | null>(null);
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const panelId = useId();
  const sheetId = useId();

  const start = () => {
    setSheetOpen(false);
    setPagesOpen(false);
    navigate(START_PATH);
  };

  // Scrolled state for the frosted ground.
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // The section in the middle of the viewport owns `aria-current`.
  useEffect(() => {
    const sections = SECTIONS.map((section) => document.getElementById(section.id)).filter(
      (node): node is HTMLElement => node !== null,
    );
    if (sections.length === 0) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActive(entry.target.id);
        }
      },
      { rootMargin: "-45% 0% -50% 0%", threshold: 0 },
    );
    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);

  // Pages: Escape and an outside pointer close it.
  useEffect(() => {
    if (!pagesOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setPagesOpen(false);
    };
    const onPointer = (event: PointerEvent) => {
      if (!pagesRef.current?.contains(event.target as Node)) setPagesOpen(false);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onPointer);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onPointer);
    };
  }, [pagesOpen]);

  // Index sheet: scroll lock, focus trap, Escape, focus restore.
  useEffect(() => {
    if (!sheetOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setSheetOpen(false);
        return;
      }
      if (event.key !== "Tab" || !sheetRef.current) return;
      const focusable = Array.from(sheetRef.current.querySelectorAll<HTMLElement>(FOCUSABLE));
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (!first || !last) return;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
      triggerRef.current?.focus();
    };
  }, [sheetOpen]);

  return (
    <>
      <header className={styles.nav} data-scrolled={scrolled ? "true" : "false"}>
        <Link to="/" className={styles.brand} aria-label="Sketchroom home">
          <Logo variant="wordmark" size="md" />
        </Link>

        <nav className={styles.links} aria-label="Main">
          {SECTIONS.map((section) => (
            <a
              key={section.id}
              className={styles.link}
              href={`#${section.id}`}
              aria-current={active === section.id ? "location" : undefined}
            >
              {section.label}
            </a>
          ))}

          <div className={styles.pages} ref={pagesRef}>
            <button
              type="button"
              className={styles.pagesTrigger}
              aria-expanded={pagesOpen}
              aria-controls={panelId}
              onClick={() => setPagesOpen(!pagesOpen)}
            >
              Pages
              <ChevronDown size={14} strokeWidth={1.75} aria-hidden="true" data-open={pagesOpen} />
            </button>
            {pagesOpen ? (
              <div className={styles.pagesPanel} id={panelId}>
                <ul className={styles.pagesList}>
                  {PAGES.map((page) => (
                    <li key={page.label}>
                      {page.id ? (
                        <a
                          className={styles.pagesItem}
                          href={`#${page.id}`}
                          onClick={() => setPagesOpen(false)}
                        >
                          <span className={styles.pagesNumber} aria-hidden="true">
                            {page.number}
                          </span>
                          {page.label}
                        </a>
                      ) : (
                        <Link
                          className={styles.pagesItem}
                          to={page.href}
                          onClick={() => setPagesOpen(false)}
                        >
                          <span className={styles.pagesNumber} aria-hidden="true" />
                          {page.label}
                        </Link>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        </nav>

        <div className={styles.actions}>
          <ThemeToggle />
          <Link className={styles.signIn} to="/signin?next=%2F">
            Sign in
          </Link>
          <span className={styles.cta}>
            <Button size="sm" onClick={start}>
              Start sketching
            </Button>
          </span>
          <button
            ref={triggerRef}
            type="button"
            className={styles.burger}
            aria-label="Open index"
            aria-expanded={sheetOpen}
            aria-controls={sheetId}
            onClick={() => setSheetOpen(true)}
          >
            <Menu size={16} strokeWidth={1.5} aria-hidden="true" />
          </button>
        </div>

        <span className={styles.progress} aria-hidden="true" />
      </header>

      {sheetOpen ? (
        <div
          ref={sheetRef}
          className={styles.sheet}
          id={sheetId}
          role="dialog"
          aria-modal="true"
          aria-label="Index"
        >
          <div className={styles.sheetHead}>
            <span className={styles.sheetTag}>000 · Index</span>
            <button
              ref={closeRef}
              type="button"
              className={styles.sheetClose}
              onClick={() => setSheetOpen(false)}
            >
              Close
            </button>
          </div>

          <nav aria-label="Index">
            <ul className={styles.sheetList}>
              {SECTIONS.map((section) => (
                <li key={section.id}>
                  <a href={`#${section.id}`} onClick={() => setSheetOpen(false)}>
                    <span className={styles.sheetNumber}>{section.number}</span>
                    {section.label}
                  </a>
                </li>
              ))}
              {PAGES.map((page) => (
                <li key={page.label}>
                  {page.id ? (
                    <a href={`#${page.id}`} onClick={() => setSheetOpen(false)}>
                      <span className={styles.sheetNumber}>{page.number}</span>
                      {page.label}
                    </a>
                  ) : (
                    <Link to={page.href} onClick={() => setSheetOpen(false)}>
                      <span className={styles.sheetNumber} aria-hidden="true" />
                      {page.label}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </nav>

          <div className={styles.sheetActions}>
            <Button onClick={start}>Start sketching</Button>
            <Link className={styles.sheetSignIn} to="/signin?next=%2F" onClick={() => setSheetOpen(false)}>
              Sign in
            </Link>
          </div>
        </div>
      ) : null}
    </>
  );
}
