import gsap from "gsap";
import { getBlockGlyphPath } from "../engine/renderer";
import type { BlockType } from "../engine/types";

export function initBento(): () => void {
  const bentoGrid = document.querySelector<HTMLElement>(".sr-bento-grid");
  if (!bentoGrid) return () => {};

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // 1. 3D tilt and spotlight on bento cards
  const cards = bentoGrid.querySelectorAll<HTMLElement>(".sr-bento-card");
  const cleanups: (() => void)[] = [];

  cards.forEach((card) => {
    const onMouseMove = (e: MouseEvent) => {
      if (reduceMotion) return;
      const rect = card.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width - 0.5;
      const y = (e.clientY - rect.top) / rect.height - 0.5;
      card.style.transform = `perspective(var(--col)) rotateY(${(x * 8).toFixed(1)}deg) rotateX(${(-y * 8).toFixed(1)}deg) translateY(calc(var(--stroke) * -2))`;
    };

    const onMouseLeave = () => {
      card.style.transform = "";
    };

    card.addEventListener("mousemove", onMouseMove);
    card.addEventListener("mouseleave", onMouseLeave);

    cleanups.push(() => {
      card.removeEventListener("mousemove", onMouseMove);
      card.removeEventListener("mouseleave", onMouseLeave);
    });
  });

  // 2. Tile 1: Live Cursors Orbit
  const orbitCursor1 = document.querySelector<SVGElement>("[data-orbit-cursor-1]");
  const orbitCursor2 = document.querySelector<SVGElement>("[data-orbit-cursor-2]");
  if (orbitCursor1 && orbitCursor2 && !reduceMotion) {
    let angle = 0;
    const orbitInterval = setInterval(() => {
      angle += 0.03;
      const r = 40;
      const x1 = Math.cos(angle) * r;
      const y1 = Math.sin(angle) * (r * 0.6);
      const x2 = Math.cos(angle + Math.PI) * r;
      const y2 = Math.sin(angle + Math.PI) * (r * 0.6);
      orbitCursor1.setAttribute("transform", `translate(${x1.toFixed(1)}, ${y1.toFixed(1)})`);
      orbitCursor2.setAttribute("transform", `translate(${x2.toFixed(1)}, ${y2.toFixed(1)})`);
    }, 16);
    cleanups.push(() => clearInterval(orbitInterval));
  }

  // 3. Tile 3: History Time Scrubber
  const scrubber = document.querySelector<HTMLInputElement>("[data-history-scrub]");
  const slabV1 = document.querySelector<SVGElement>("[data-slab-v1]");
  const slabV2 = document.querySelector<SVGElement>("[data-slab-v2]");
  const slabV3 = document.querySelector<SVGElement>("[data-slab-v3]");
  const historyLabel = document.querySelector<HTMLElement>("[data-history-label]");

  if (scrubber) {
    const updateHistory = () => {
      const val = Number.parseInt(scrubber.value, 10);
      if (slabV1) slabV1.style.opacity = val >= 1 ? "1" : "0.2";
      if (slabV2) slabV2.style.opacity = val >= 2 ? "1" : "0.2";
      if (slabV3) slabV3.style.opacity = val >= 3 ? "1" : "0.2";
      if (historyLabel) {
        historyLabel.textContent = `V${val}.0 · ${val === 3 ? "Current" : "Snapshot restored"}`;
      }
    };
    scrubber.addEventListener("input", updateHistory);
    cleanups.push(() => scrubber.removeEventListener("input", updateHistory));
  }

  // 4. Tile 4: Spec Typing Animation
  const specLinesContainer = document.querySelector<HTMLElement>("[data-bento-spec-lines]");
  if (specLinesContainer && !reduceMotion) {
    const lines = [
      "# Spec: payments.md",
      "status: committed",
      "exports: [api, queue]",
      "agent target: claude-code",
    ];
    let lineIdx = 0;
    let charIdx = 0;
    let currentLineEl: HTMLElement | null = null;

    const typeInterval = setInterval(() => {
      if (lineIdx >= lines.length) {
        lineIdx = 0;
        charIdx = 0;
        specLinesContainer.innerHTML = "";
        return;
      }

      if (charIdx === 0) {
        currentLineEl = document.createElement("div");
        currentLineEl.className = "sr-mono-line";
        specLinesContainer.appendChild(currentLineEl);
      }

      const text = lines[lineIdx];
      if (currentLineEl) {
        currentLineEl.textContent = text.slice(0, charIdx + 1);
      }
      charIdx += 1;

      if (charIdx >= text.length) {
        lineIdx += 1;
        charIdx = 0;
      }
    }, 70);
    cleanups.push(() => clearInterval(typeInterval));
  }

  // 5. Tile 5: Works Without AI Toggle
  const aiToggle = document.querySelector<HTMLButtonElement>("[data-ai-toggle]");
  const aiElements = document.querySelectorAll<HTMLElement>("[data-ai-element]");
  const aiStatusLabel = document.querySelector<HTMLElement>("[data-ai-status-label]");
  if (aiToggle) {
    let aiActive = true;
    const toggleAI = () => {
      aiActive = !aiActive;
      aiToggle.setAttribute("aria-checked", String(aiActive));
      aiElements.forEach((el) => {
        el.style.opacity = aiActive ? "1" : "0.15";
      });
      if (aiStatusLabel) {
        aiStatusLabel.textContent = aiActive ? "AI: Active (Dashed)" : "AI: Off (Canvas 100% active)";
      }
      aiToggle.classList.toggle("sr-toggle-off", !aiActive);
    };
    aiToggle.addEventListener("click", toggleAI);
    cleanups.push(() => aiToggle.removeEventListener("click", toggleAI));
  }

  // 6. Tile 6: Typed Blocks Morphing
  const morphGlyph = document.querySelector<SVGPathElement>("[data-morph-glyph]");
  const morphLabel = document.querySelector<HTMLElement>("[data-morph-label]");
  if (morphGlyph && !reduceMotion) {
    const types: BlockType[] = ["screen", "api", "service", "database", "queue", "external"];
    let typeIdx = 0;
    const morphInterval = setInterval(() => {
      typeIdx = (typeIdx + 1) % types.length;
      const nextType = types[typeIdx];
      const nextD = getBlockGlyphPath(nextType);
      gsap.to(morphGlyph, {
        opacity: 0,
        scale: 0.8,
        duration: 0.2,
        onComplete: () => {
          morphGlyph.setAttribute("d", nextD);
          if (morphLabel) morphLabel.textContent = nextType;
          gsap.to(morphGlyph, {
            opacity: 1,
            scale: 1,
            duration: 0.25,
            ease: "back.out(1.7)",
          });
        },
      });
    }, 2200);
    cleanups.push(() => clearInterval(morphInterval));
  }

  return () => {
    cleanups.forEach((c) => c());
  };
}
