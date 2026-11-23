import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SceneCanvas } from "../engine/SceneCanvas";

export function initFilm(): () => void {
  const stage = document.querySelector<HTMLElement>(".sr-film-section");
  const canvasHost = document.querySelector<HTMLElement>("[data-film-scene]");
  if (!stage || !canvasHost) return () => {};

  gsap.registerPlugin(ScrollTrigger);

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isMobile = window.innerWidth < 1024;

  const canvas = new SceneCanvas({
    container: canvasHost,
    initialT: reduceMotion ? 1 : 0,
    interactive: false,
  });

  const steps = stage.querySelectorAll<HTMLElement>(".sr-film-step");
  const dock = stage.querySelector<HTMLElement>(".sr-glass-dock");
  const zoom = stage.querySelector<HTMLElement>(".sr-glass-zoom");
  const spec = stage.querySelector<HTMLElement>(".sr-glass-spec");
  const specLines = stage.querySelector<HTMLElement>("[data-spec-markdown]");
  const fileTree = stage.querySelector<HTMLElement>("[data-spec-tree]");
  const copyChip = stage.querySelector<HTMLElement>("[data-spec-copy]");

  function setStep(index: number) {
    steps.forEach((s, idx) => {
      s.classList.toggle("sr-step-active", idx === index);
    });

    if (index === 0) {
      canvas.setState("sketch");
    } else if (index === 1) {
      canvas.setState("propose");
    } else if (index === 2) {
      canvas.setState("commit");
    } else if (index === 3) {
      canvas.setState("export");
      if (specLines) specLines.style.opacity = "1";
      if (fileTree) fileTree.style.opacity = "1";
      if (copyChip) copyChip.classList.add("sr-chip-pulse");
    }
  }

  if (reduceMotion || isMobile) {
    canvas.scrub(1);
    dock?.classList.add("sr-glass-visible");
    zoom?.classList.add("sr-glass-visible");
    spec?.classList.add("sr-glass-visible");
    setStep(2);
    return () => {
      canvas.destroy();
    };
  }

  const filmTimeline = gsap.timeline({
    scrollTrigger: {
      trigger: stage,
      start: "top top",
      end: "bottom bottom",
      scrub: 0.6,
      onUpdate: (self) => {
        const p = self.progress;

        // 1. Scrub t from 0 to 1 during the first 35% of the film
        const tProgress = Math.min(1, p / 0.35);
        canvas.scrub(tProgress);

        // Glass chrome slides in once t > 0.4
        const showGlass = tProgress > 0.4;
        dock?.classList.toggle("sr-glass-visible", showGlass);
        zoom?.classList.toggle("sr-glass-visible", showGlass);
        spec?.classList.toggle("sr-glass-visible", showGlass && p > 0.6);

        // 2. Drive the 4 film steps across the remaining scroll
        if (p < 0.25) {
          setStep(0); // 001 Sketch
        } else if (p < 0.5) {
          setStep(1); // 002 Propose
        } else if (p < 0.75) {
          setStep(2); // 003 Commit
        } else {
          setStep(3); // 004 Export
        }
      },
    },
  });

  return () => {
    filmTimeline.scrollTrigger?.kill();
    filmTimeline.kill();
    canvas.destroy();
  };
}
