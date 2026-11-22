/**
 * Landing motion (docs/03 4.1): hero fragments float, sections reveal once,
 * smooth scrolling via Lenis. Everything is off under prefers-reduced-motion.
 */
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import "lenis/dist/lenis.css";

const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");

if (!reduceMotion.matches) {
  gsap.registerPlugin(ScrollTrigger);

  const lenis = new Lenis({ autoRaf: false, anchors: true });
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);

  // Transform only: the H1 is the LCP element and must never wait on JS.
  gsap.from(".hero-eyebrow, .hero h1, .hero-sub, .hero-actions, .hero-note", {
    y: 16,
    duration: 0.9,
    ease: "power3.out",
    stagger: 0.08,
  });

  gsap.utils.toArray<HTMLElement>(".reveal").forEach((element) => {
    gsap.from(element, {
      y: 24,
      duration: 0.8,
      ease: "power3.out",
      scrollTrigger: { trigger: element, start: "top 85%", once: true },
    });
  });

  gsap.utils.toArray<HTMLElement>(".fragment").forEach((element, index) => {
    gsap.to(element, {
      y: -8,
      duration: 3 + index * 0.2,
      ease: "sine.inOut",
      repeat: -1,
      yoyo: true,
      delay: index * 0.15,
    });
  });

  reduceMotion.addEventListener("change", () => {
    lenis.destroy();
    ScrollTrigger.getAll().forEach((trigger) => trigger.kill());
    gsap.killTweensOf(".fragment");
  });
}
