import { createAvatar } from "@dicebear/core";
import * as botttsNeutral from "@dicebear/bottts-neutral";
import { useEffect, useMemo, useRef } from "react";
import styles from "./auth-bot.module.css";

/**
 * The sign-in form's state vocabulary. DiceBear has no states of its own, so
 * AuthBot maps each mood to a posture instead of an expression.
 */
export type AuthMood =
  | "idle"
  | "listening"
  | "writing"
  | "working"
  | "curious"
  | "confused"
  | "sleeping";

/** Pointer silence (ms) after which the lean relaxes into an idle drift. */
const POINTER_FRESH_MS = 2500;

/**
 * Maps a pixel offset from the avatar centre to a lean: a few pixels of
 * travel and a degree or two of rotation, tanh-softened so the far corner
 * of the screen never slams the companion into the frame edge. A dead zone
 * around the centre keeps the rest pose still.
 */
function leanFor(dx: number, dy: number, radius: number): { x: number; y: number; rotate: number } {
  const distance = Math.hypot(dx, dy);
  if (distance < radius * 0.08 || distance === 0) return { x: 0, y: 0, rotate: 0 };
  const magnitude = Math.tanh(distance / (radius * 0.75));
  return {
    x: (dx / distance) * magnitude * 7,
    y: (dy / distance) * magnitude * 5,
    rotate: (dx / distance) * magnitude * 2.4,
  };
}

type PointerSample = { x: number; y: number; at: number };

/**
 * The sign-in companion: a DiceBear bottts-neutral robot (seed "Sketchroom")
 * rendered monochrome by CSS filter to sit on the ink stage in both themes.
 * It has no eyes to track with, so attention is posture: the whole companion
 * leans a few pixels toward a fine pointer, watches the focused field while
 * the form is typed in, drifts when idle, and slumps away ("looking away")
 * while a password is typed. Poking spins it.
 */
export function AuthBot({
  mood,
  poke,
  label,
  lookAtForm = false,
}: {
  mood: AuthMood;
  /** Increments when something should earn a spin. */
  poke: number;
  label: string;
  /** While true, the companion leans toward the focused form field. */
  lookAtForm?: boolean;
}) {
  const artRef = useRef<HTMLDivElement | null>(null);
  const moodRef = useRef<AuthMood>(mood);
  const lookRef = useRef(lookAtForm);
  const pointerRef = useRef<PointerSample | null>(null);

  // One fixed face for the life of the product: identity over variety.
  const svg = useMemo(
    () => createAvatar(botttsNeutral, { seed: "Sketchroom", backgroundColor: [] }).toString(),
    [],
  );

  useEffect(() => {
    moodRef.current = mood;
  }, [mood]);

  useEffect(() => {
    lookRef.current = lookAtForm;
  }, [lookAtForm]);

  // Poking restarts the spin animation.
  useEffect(() => {
    if (poke === 0) return;
    const art = artRef.current;
    const spinning = styles.spinning;
    if (!art || !spinning) return;
    art.classList.remove(spinning);
    void art.offsetWidth;
    art.classList.add(spinning);
  }, [poke]);

  useEffect(() => {
    const art = artRef.current;
    if (!art) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let frame = 0;
    let last = performance.now();
    const current = { x: 0, y: 0, rotate: 0 };
    const applied = { x: 0, y: 0, rotate: 0 };

    const onMove = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      pointerRef.current = { x: event.clientX, y: event.clientY, at: performance.now() };
    };
    const onLeave = () => {
      pointerRef.current = null;
    };

    const targetFor = (now: number) => {
      const moodNow = moodRef.current;
      // Password: the companion looks away and slumps. Privacy, performed.
      if (moodNow === "sleeping") return { x: 0, y: 7, rotate: -3 };

      const box = art.getBoundingClientRect();
      if (box.width === 0) return { x: 0, y: 0, rotate: 0 };
      const cx = box.left + box.width / 2;
      const cy = box.top + box.height / 2;
      const radius = Math.max(box.width, box.height) * 0.5;

      if (lookRef.current) {
        const active = document.activeElement;
        if (active instanceof HTMLElement && /^(INPUT|TEXTAREA)$/.test(active.tagName)) {
          const rect = active.getBoundingClientRect();
          if (rect.width > 0) {
            return leanFor(rect.left + rect.width / 2 - cx, rect.top + rect.height / 2 - cy, radius * 0.45);
          }
        }
      }

      const pointer = pointerRef.current;
      if (pointer && now - pointer.at < POINTER_FRESH_MS) {
        return leanFor(pointer.x - cx, pointer.y - cy, radius);
      }

      if (moodNow === "idle" || moodNow === "listening") {
        const t = now / 1000;
        return {
          x: Math.sin(t * 0.37) * 3 + Math.sin(t * 0.13) * 1.5,
          y: Math.sin(t * 0.29 + 1.3) * 2,
          rotate: Math.sin(t * 0.37) * 0.8,
        };
      }
      return { x: 0, y: 0, rotate: 0 };
    };

    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      const target = targetFor(now);
      const k = 1 - Math.exp(-dt * 7);
      current.x += (target.x - current.x) * k;
      current.y += (target.y - current.y) * k;
      current.rotate += (target.rotate - current.rotate) * k;

      const moved =
        Math.abs(current.x - applied.x) > 0.05 ||
        Math.abs(current.y - applied.y) > 0.05 ||
        Math.abs(current.rotate - applied.rotate) > 0.02;
      if (!moved) return;
      applied.x = current.x;
      applied.y = current.y;
      applied.rotate = current.rotate;
      art.style.transform = `translate(${current.x.toFixed(2)}px, ${current.y.toFixed(2)}px) rotate(${current.rotate.toFixed(2)}deg)`;
    };

    frame = requestAnimationFrame(tick);
    addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerleave", onLeave);

    return () => {
      cancelAnimationFrame(frame);
      removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return (
    <button
      type="button"
      className={styles.bot}
      aria-label={`${label}. Poke to make it spin.`}
      onClick={() => {
        const art = artRef.current;
        const spinning = styles.spinning;
        if (!art || !spinning) return;
        art.classList.remove(spinning);
        void art.offsetWidth;
        art.classList.add(spinning);
      }}
    >
      <div className={styles.avatar} ref={artRef} role="img" aria-label={label}>
        <div
          className={styles.avatarArt}
          aria-hidden="true"
          dangerouslySetInnerHTML={{ __html: svg }}
        />
      </div>
    </button>
  );
}
