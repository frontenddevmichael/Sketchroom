import gsap from "gsap";
import { SceneCanvas } from "../engine/SceneCanvas";

export function initHero(): () => void {
  const container = document.querySelector<HTMLElement>("[data-hero-scene]");
  if (!container) return () => {};

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Split H1 text into letters for letter-by-letter reveal
  const h1 = document.querySelector<HTMLElement>(".sr-hero-h1");
  if (h1 && !reduceMotion) {
    const text = h1.textContent || "";
    h1.textContent = "";
    h1.setAttribute("aria-label", text);
    const chars = text.split("").map((ch) => {
      const span = document.createElement("span");
      span.textContent = ch;
      span.style.display = "inline-block";
      span.style.opacity = "0";
      span.style.transform = "translateY(var(--sp-2))";
      h1.appendChild(span);
      return span;
    });

    gsap.to(chars, {
      opacity: 1,
      y: 0,
      duration: 0.35,
      stagger: 0.015,
      ease: "power2.out",
      delay: 0.15,
    });
  }

  // Initialize SceneCanvas
  const canvas = new SceneCanvas({
    container,
    initialT: 0,
    interactive: true,
  });

  if (!reduceMotion) {
    // 1. Initial load sequence within 300ms
    setTimeout(() => {
      canvas.play("load");
    }, 200);

    // 2. Idle proposal loop every 12 seconds
    const interval = setInterval(() => {
      canvas.play("propose-cycle");
    }, 12000);

    // 3. Pointer parallax
    const onMouseMove = (e: MouseEvent) => {
      const x = (e.clientX / window.innerWidth - 0.5) * 2;
      const y = (e.clientY / window.innerHeight - 0.5) * 2;
      canvas.pointer(x, y);
    };

    window.addEventListener("mousemove", onMouseMove, { passive: true });

    return () => {
      clearInterval(interval);
      window.removeEventListener("mousemove", onMouseMove);
      canvas.destroy();
    };
  }

  return () => {
    canvas.destroy();
  };
}
