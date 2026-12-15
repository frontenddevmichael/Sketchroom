import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, Pause, Play } from "lucide-react";
import styles from "./auth-slides.module.css";

/** How long each canvas state stays on the pane before the next fades in. */
const ROTATE_MS = 6000;

const SLIDES = [
  {
    id: "proposed",
    statement: "Dashed is a proposal. Nothing counts on the sheet until a person commits it.",
    image: "/auth/proposed.webp",
  },
  {
    id: "committed",
    statement:
      "Solid ink is a decision. The committed sheet compiles, with no AI call, into a spec agents can build from.",
    image: "/auth/committed.webp",
  },
  {
    id: "presence",
    statement: "Concentric arcs are the people in the room. Every mark lands on the sheet as it is drawn.",
    image: "/auth/presence.webp",
  },
] as const;

function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * The visual pane of the account sheet. Three abstract frames rotate on a
 * timer, each with its own line; frame and line blur-fade together. Auto-play
 * starts off under reduced motion, pauses on hover and when the tab is hidden,
 * and has an explicit play/pause control.
 */
export function AuthSlides() {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(() => !prefersReducedMotion());
  const [hovered, setHovered] = useState(false);
  const [hidden, setHidden] = useState(() => typeof document !== "undefined" && document.hidden);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = () => {
      if (reduced.matches) setPlaying(false);
    };
    reduced.addEventListener("change", onChange);
    return () => reduced.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    const onVisibility = () => setHidden(document.hidden);
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  useEffect(() => {
    if (!playing || hovered || hidden) return;
    const timer = window.setTimeout(() => {
      setIndex((current) => (current + 1) % SLIDES.length);
    }, ROTATE_MS);
    return () => window.clearTimeout(timer);
  }, [index, playing, hovered, hidden]);

  const count = SLIDES.length;
  const previous = () => setIndex((current) => (current - 1 + count) % count);
  const next = () => setIndex((current) => (current + 1) % count);

  return (
    <aside
      className={styles.pane}
      aria-label="Sketchroom canvas states"
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
    >
      <div className={styles.artStack} aria-hidden="true">
        {SLIDES.map((slide, i) => (
          <div key={slide.id} className={styles.artLayer} data-active={i === index}>
            <img
              className={styles.photo}
              src={slide.image}
              alt=""
              draggable={false}
              decoding="async"
            />
          </div>
        ))}
      </div>
      <div className={styles.shade} aria-hidden="true" />

      <div className={styles.glass}>
        <div className={styles.captions}>
          {SLIDES.map((slide, i) => (
            <div
              key={slide.id}
              className={styles.caption}
              data-active={i === index}
              aria-hidden={i !== index}
            >
              <p className={styles.statement}>{slide.statement}</p>
            </div>
          ))}
        </div>

        <div className={styles.controls}>
          <div className={styles.meter} aria-hidden="true">
            {SLIDES.map((slide, i) => (
              <span
                key={slide.id}
                className={styles.segment}
                data-active={i === index}
                data-past={i < index}
              />
            ))}
          </div>
          <div className={styles.buttons}>
            <button type="button" className={styles.control} onClick={previous} aria-label="Previous state">
              <ArrowLeft size={18} strokeWidth={1.5} aria-hidden="true" />
            </button>
            <button
              type="button"
              className={styles.control}
              onClick={() => setPlaying((value) => !value)}
              aria-label={playing ? "Pause slideshow" : "Play slideshow"}
            >
              {playing ? (
                <Pause size={18} strokeWidth={1.5} aria-hidden="true" />
              ) : (
                <Play size={18} strokeWidth={1.5} aria-hidden="true" />
              )}
            </button>
            <button type="button" className={styles.control} onClick={next} aria-label="Next state">
              <ArrowRight size={18} strokeWidth={1.5} aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}
