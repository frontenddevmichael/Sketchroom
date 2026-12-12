import { useEffect, useRef } from "react";
import { GrokBot, type GrokBotInit, type Vec2 } from "../vendor/grokbot/index";
import styles from "./auth-bot.module.css";

export type AuthMood = NonNullable<GrokBotInit["state"]>;

/** How far the eyes may travel, in normalized gaze units. The engine maps 1.0
 * to the sphere edge, where the far eye disappears; 0.82 keeps both eyes on
 * the face at every angle. */
const MAX_GAZE = 0.82;
/** Pointer silence (ms) after which the eyes stop following and start wandering. */
const POINTER_FRESH_MS = 2500;

/**
 * One pinned expression per mood, chosen from the engine's 25 rings for a
 * centred face: the state pools are directional look-poses (centroids up to
 * 76 units off-centre), and gaze authority (±13 units) cannot pull them
 * back. Pinning keeps the face readable; gaze, turn and the morph spring
 * still supply the motion. Sleeping is the flat closed line (13) — the
 * password pose.
 */
const MOOD_EXPRESSIONS: Partial<Record<AuthMood, GrokBotInit["expression"]>> = {
  idle: 10,
  listening: 19,
  writing: 1,
  working: 17,
  curious: 8,
  confused: 5,
  sleeping: 13,
};

/**
 * Maps a pixel offset from the face centre to a gaze vector. Magnitude grows
 * with `tanh`, so the eyes lead the pointer eagerly nearby and settle instead
 * of slamming into the edge when the pointer is far away (the form lives on
 * the other half of the screen). A dead zone around the centre keeps the rest
 * pose still. Vertical travel is damped: the sphere clips less vertically,
 * but full travel reads as rolling eyes.
 */
function softGaze(dx: number, dy: number, radius: number): Vec2 {
  const distance = Math.hypot(dx, dy);
  if (distance < radius * 0.08 || distance === 0) return { x: 0, y: 0 };
  const magnitude = Math.tanh(distance / (radius * 0.75)) * MAX_GAZE;
  return {
    x: (dx / distance) * magnitude,
    y: (dy / distance) * magnitude * 0.8,
  };
}

type PointerSample = { x: number; y: number; at: number };

/**
 * The Grok Bot avatar from `grokbot-web` (BSD-3-Clause, a Canvas 2D port of
 * nasawz/GrokBot), not a look-alike drawn here: its own 39 states, 25
 * expressions, gaze projection and blink cadence do the reacting.
 *
 * Gaze policy lives here, not in the engine: follow a fine pointer with a
 * soft, damped mapping; watch the focused field while the form is being
 * typed in; wander idly when nothing has moved; never track touch drags;
 * never move under reduced motion. The palette follows the sheet theme.
 */
export function AuthBot({
  mood,
  poke,
  label,
  lookAtForm = false,
}: {
  mood: AuthMood;
  /** Increments when something should earn a blink and a head turn. */
  poke: number;
  label: string;
  /** While true, the eyes watch the focused form field instead of the pointer. */
  lookAtForm?: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const botRef = useRef<GrokBot | null>(null);
  const moodRef = useRef<AuthMood>(mood);
  const lookRef = useRef(lookAtForm);
  const pointerRef = useRef<PointerSample | null>(null);

  useEffect(() => {
    moodRef.current = mood;
  }, [mood]);

  useEffect(() => {
    lookRef.current = lookAtForm;
  }, [lookAtForm]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const palette = () => {
      const tokens = getComputedStyle(document.documentElement);
      const read = (name: string) => tokens.getPropertyValue(name).trim();
      return {
        bodyColor: read("--paper"),
        eyeColor: read("--ink"),
        guideColor: read("--hair"),
        centroidColor: read("--hair-strong"),
      };
    };

    const bot = new GrokBot(canvas, {
      state: "idle",
      shape: "squircle",
      expression: MOOD_EXPRESSIONS.idle ?? null,
      size: "auto",
      eyeScale: 1.35,
      emphasis: true,
      springFrequency: 8,
      autoBlink: true,
      autoExpression: false,
      ariaLabel: label,
      theme: palette(),
    });
    botRef.current = bot;

    // The sheet can flip light↔dark after mount; the palette follows.
    const themeObserver = new MutationObserver(() => {
      botRef.current?.update({ theme: palette() });
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });

    return () => {
      themeObserver.disconnect();
      bot.destroy();
      botRef.current = null;
    };
  }, [label]);

  useEffect(() => {
    botRef.current?.update({ state: mood, expression: MOOD_EXPRESSIONS[mood] ?? null });
  }, [mood]);

  useEffect(() => {
    if (poke === 0) return;
    const bot = botRef.current;
    if (!bot) return;
    void bot.blink();
  }, [poke]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let frame = 0;
    let last = performance.now();
    const current: Vec2 & { turn: number } = { x: 0, y: 0, turn: 0 };
    const applied: Vec2 & { turn: number } = { x: 0, y: 0, turn: 0 };

    const onMove = (event: PointerEvent) => {
      // Touch drags scroll the page; eyes chasing them read as drunk.
      if (event.pointerType === "touch") return;
      pointerRef.current = { x: event.clientX, y: event.clientY, at: performance.now() };
    };
    const onLeave = () => {
      pointerRef.current = null;
    };

    const targetFor = (now: number): Vec2 => {
      const moodNow = moodRef.current;
      // Sleeping is the password state: eyes closed, face still.
      if (moodNow === "sleeping") return { x: 0, y: 0 };

      const box = canvas.getBoundingClientRect();
      if (box.width === 0) return { x: 0, y: 0 };
      const cx = box.left + box.width / 2;
      const cy = box.top + box.height / 2;
      const radius = Math.max(box.width, box.height) * 0.5;

      if (lookRef.current) {
        const active = document.activeElement;
        if (active instanceof HTMLElement && /^(INPUT|TEXTAREA)$/.test(active.tagName)) {
          const rect = active.getBoundingClientRect();
          if (rect.width > 0) {
            return softGaze(rect.left + rect.width / 2 - cx, rect.top + rect.height / 2 - cy, radius * 0.45);
          }
        }
      }

      const pointer = pointerRef.current;
      if (pointer && now - pointer.at < POINTER_FRESH_MS) {
        return softGaze(pointer.x - cx, pointer.y - cy, radius);
      }

      if (moodNow === "idle") {
        const t = now / 1000;
        return {
          x: Math.sin(t * 0.37) * 0.28 + Math.sin(t * 0.13) * 0.12,
          y: Math.sin(t * 0.29 + 1.3) * 0.16,
        };
      }
      return { x: 0, y: 0 };
    };

    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      const target = targetFor(now);
      // Exponential damping: fast enough to feel alive, stiff enough not to swim.
      const k = 1 - Math.exp(-dt * 11);
      current.x += (target.x - current.x) * k;
      current.y += (target.y - current.y) * k;
      const targetTurn = current.x * 0.16;
      current.turn += (targetTurn - current.turn) * k;

      const moved =
        Math.abs(current.x - applied.x) > 0.002 ||
        Math.abs(current.y - applied.y) > 0.002 ||
        Math.abs(current.turn - applied.turn) > 0.002;
      if (!moved) return;
      applied.x = current.x;
      applied.y = current.y;
      applied.turn = current.turn;
      botRef.current?.update({ gaze: { x: current.x, y: current.y }, turn: current.turn });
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
        const bot = botRef.current;
        if (!bot) return;
        void bot.spin({ turns: 1, durationMs: 900 });
      }}
    >
      <canvas ref={canvasRef} className={styles.canvas} />
    </button>
  );
}
