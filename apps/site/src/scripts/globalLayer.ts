import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import "lenis/dist/lenis.css";

export function initGlobalLayer(): () => void {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // 1. Lenis Smooth Scroll
  let lenis: Lenis | null = null;
  if (!reduceMotion) {
    gsap.registerPlugin(ScrollTrigger);
    lenis = new Lenis({ autoRaf: false, anchors: true });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((time) => lenis?.raf(time * 1000));
    gsap.ticker.lagSmoothing(0);
  }

  // 2. Top Progress Hairline: dashed turning solid as you scroll
  const scrollBar = document.querySelector<HTMLElement>(".sr-scroll-bar");
  const onScroll = () => {
    if (!scrollBar) return;
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    const progress = maxScroll > 0 ? (window.scrollY / maxScroll) * 100 : 0;
    scrollBar.style.width = `${progress}%`;
  };
  window.addEventListener("scroll", onScroll, { passive: true });

  // 3. Custom Cursor: SVG spearhead pointer + expanding ring
  //    The .sr-cursor element holds an inline SVG arrow; its top-left corner
  //    is placed exactly at the mouse coordinates so the arrow tip lands there.
  //    The ring is centred on the same point and expands over interactive elements.
  const cursorEl = document.querySelector<HTMLElement>(".sr-cursor");
  const cursorRing = document.querySelector<HTMLElement>(".sr-cursor-ring");

  // Inject the monochrome spearhead SVG once; the tip sits on the pointer.
  if (cursorEl && !cursorEl.firstChild) {
    cursorEl.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false">
      <path d="M0 0 L13.6 7.2 L7.4 9.4 L4.4 15.6 Z" fill="currentColor" stroke="var(--surface)" stroke-width="1" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>
    </svg>`;
  }

  const onMouseMove = (e: MouseEvent) => {
    if (!cursorEl || !cursorRing) return;
    // Tip is top-left of the element; no centering offset needed
    cursorEl.style.left = `${e.clientX}px`; // tokens-check-ignore
    cursorEl.style.top = `${e.clientY}px`; // tokens-check-ignore
    // Ring stays centred on the tip
    cursorRing.style.left = `${e.clientX}px`; // tokens-check-ignore
    cursorRing.style.top = `${e.clientY}px`; // tokens-check-ignore
  };

  const interactiveElements = document.querySelectorAll<HTMLElement>("a, button, input, summary, [role='button']");
  interactiveElements.forEach((el) => {
    el.addEventListener("mouseenter", () => {
      document.body.classList.add("sr-cursor-active");
    });
    el.addEventListener("mouseleave", () => {
      document.body.classList.remove("sr-cursor-active");
    });
  });

  window.addEventListener("mousemove", onMouseMove, { passive: true });

  return () => {
    window.removeEventListener("scroll", onScroll);
    window.removeEventListener("mousemove", onMouseMove);
    lenis?.destroy();
  };
}
