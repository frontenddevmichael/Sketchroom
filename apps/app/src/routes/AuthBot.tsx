import { useEffect, useRef } from "react";
import { GrokBot, type GrokBotInit } from "../vendor/grokbot/index";
import styles from "./auth-bot.module.css";

export type AuthMood = NonNullable<GrokBotInit["state"]>;

/**
 * The Grok Bot avatar from `grokbot-web` (BSD-3-Clause, a Canvas 2D port of
 * nasawz/GrokBot), not a look-alike drawn here: its own 39 states, 25
 * expressions, gaze projection and blink cadence do the reacting.
 * The page feeds it a mood; gaze follows the pointer across the whole tab.
 */
export function AuthBot({
  mood,
  poke,
  label,
}: {
  mood: AuthMood;
  /** Increments when something should earn a blink and a head turn. */
  poke: number;
  label: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const botRef = useRef<GrokBot | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const tokens = getComputedStyle(document.documentElement);
    const read = (name: string) => tokens.getPropertyValue(name).trim();
    const bot = new GrokBot(canvas, {
      state: "idle",
      shape: "blob",
      size: "auto",
      autoBlink: true,
      autoExpression: true,
      ariaLabel: label,
      theme: { bodyColor: read("--paper"), eyeColor: read("--ink") },
    });
    botRef.current = bot;
    return () => {
      bot.destroy();
      botRef.current = null;
    };
  }, [label]);

  useEffect(() => {
    botRef.current?.update({ state: mood });
  }, [mood]);

  useEffect(() => {
    if (poke === 0) return;
    const bot = botRef.current;
    if (!bot) return;
    void bot.blink();
  }, [poke]);

  useEffect(() => {
    const onMove = (event: PointerEvent) => {
      const canvas = canvasRef.current;
      const bot = botRef.current;
      if (!canvas || !bot) return;
      const box = canvas.getBoundingClientRect();
      if (box.width === 0) return;
      const x = Math.max(-1, Math.min(1, ((event.clientX - box.left) / box.width) * 2 - 1));
      const y = Math.max(-1, Math.min(1, ((event.clientY - box.top) / box.height) * 2 - 1));
      bot.update({ gaze: { x, y }, turn: x * 0.12 });
    };
    const onLeave = () => botRef.current?.update({ gaze: { x: 0, y: 0 }, turn: 0 });
    addEventListener("pointermove", onMove, { passive: true });
    addEventListener("pointerleave", onLeave);
    return () => {
      removeEventListener("pointermove", onMove);
      removeEventListener("pointerleave", onLeave);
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
