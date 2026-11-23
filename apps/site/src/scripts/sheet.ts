import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";

const STAGE_LABEL: Record<string, string> = {
  sketch: "001 · Sketch",
  propose: "002 · Propose",
  commit: "003 · Commit",
  export: "004 · Export",
};

export function initSheet(): () => void {
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // 1. Sheet progress hairline
  const root = document.documentElement;
  const progress = () => {
    const max = root.scrollHeight - innerHeight;
    root.style.setProperty("--sheet-progress", String(max > 0 ? scrollY / max : 0));
  };
  progress();
  addEventListener("scroll", progress, { passive: true });

  // 2. Mobile sheet index
  const dialog = document.querySelector<HTMLDialogElement>("#sheet-index");
  const toggle = document.querySelector<HTMLButtonElement>("[data-index-toggle]");
  const close = document.querySelector<HTMLButtonElement>("[data-index-close]");
  const setOpen = (open: boolean) => {
    if (!dialog) return;
    if (open) dialog.showModal();
    else dialog.close();
    toggle?.setAttribute("aria-expanded", String(open));
    document.body.style.overflow = open ? "hidden" : "";
  };
  toggle?.addEventListener("click", () => setOpen(true));
  close?.addEventListener("click", () => setOpen(false));
  dialog?.addEventListener("click", (event) => {
    if (event.target === dialog) setOpen(false);
  });
  dialog?.querySelectorAll("a").forEach((link) =>
    link.addEventListener("click", () => setOpen(false)),
  );
  dialog?.addEventListener("close", () => {
    toggle?.setAttribute("aria-expanded", "false");
    document.body.style.overflow = "";
  });

  // 3. Index links follow the section in view
  const links = [...document.querySelectorAll<HTMLAnchorElement>(".index-link")];
  const sections = links
    .map((link) => document.querySelector<HTMLElement>(link.getAttribute("href") ?? ""))
    .filter((section): section is HTMLElement => Boolean(section));

  const sectionObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        links.forEach((link) =>
          link.setAttribute(
            "aria-current",
            link.getAttribute("href") === `#${entry.target.id}` ? "true" : "false",
          ),
        );
      }
    },
    { rootMargin: "-45% 0% -50% 0%" },
  );
  sections.forEach((section) => sectionObserver.observe(section));

  // 4. Method: the drawing follows the step in view
  const figure = document.querySelector<HTMLElement>("[data-method-figure]");
  const state = document.querySelector<HTMLElement>("[data-method-state]");
  const steps = [...document.querySelectorAll<HTMLElement>("[data-stage]")].filter(
    (element) => element.classList.contains("step"),
  );
  const setStage = (stage: string) => {
    figure?.setAttribute("data-stage", stage);
    if (state) state.textContent = STAGE_LABEL[stage] ?? stage;
    steps.forEach((step) => step.classList.toggle("is-active", step.dataset.stage === stage));
  };

  if (reduceMotion) {
    setStage("export");
  } else {
    const stepObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setStage((entry.target as HTMLElement).dataset.stage ?? "sketch");
        }
      },
      { rootMargin: "-40% 0% -45% 0%" },
    );
    steps.forEach((step) => stepObserver.observe(step));
  }

  if (reduceMotion) {
    addEventListener("scroll", progress, { passive: true });
    return () => {
      removeEventListener("scroll", progress);
      sectionObserver.disconnect();
      dialog?.close();
    };
  }

  // 5. Motion
  gsap.registerPlugin(ScrollTrigger);
  const lenis = new Lenis({ autoRaf: false, anchors: true });
  lenis.on("scroll", ScrollTrigger.update);
  const tick = (time: number) => lenis.raf(time * 1000);
  gsap.ticker.add(tick);
  gsap.ticker.lagSmoothing(0);

  // Hero: three lines rise from behind their own rule.
  gsap.from(".hero-title .line > span", {
    yPercent: 108,
    duration: 0.9,
    ease: "power3.out",
    stagger: 0.09,
    delay: 0.1,
  });

  // Plate: blocks land on the grid, wires draw after them.
  // Transform only: the plate is never invisible, even mid-reveal.
  gsap.from("[data-plate-item]", {
    y: 14,
    duration: 0.6,
    ease: "power2.out",
    stagger: 0.08,
    delay: 0.35,
  });

  gsap.utils.toArray<SVGPathElement>(".plate-wires .wire").forEach((path, index) => {
    const length = path.getTotalLength();
    gsap.fromTo(
      path,
      { strokeDasharray: length, strokeDashoffset: length },
      { strokeDashoffset: 0, duration: 0.7, ease: "power2.inOut", delay: 0.5 + index * 0.12 },
    );
  });

  gsap.from(".plate-pill", {
    opacity: 0,
    duration: 0.4,
    delay: 1.15,
    stagger: 0.08,
  });

  // Plate parallax: the sheet tilts a fraction as the pointer crosses it.
  const plate = document.querySelector<HTMLElement>("[data-plate]");
  if (plate) {
    const onMove = (event: PointerEvent) => {
      const box = plate.getBoundingClientRect();
      const x = (event.clientX - box.left) / box.width - 0.5;
      const y = (event.clientY - box.top) / box.height - 0.5;
      gsap.to(plate, {
        rotateY: x * 4,
        rotateX: -y * 3,
        transformPerspective: 900,
        duration: 0.6,
        ease: "power2.out",
      });
    };
    const onLeave = () => gsap.to(plate, { rotateX: 0, rotateY: 0, duration: 0.7 });
    plate.addEventListener("pointermove", onMove);
    plate.addEventListener("pointerleave", onLeave);
  }

  // Document: rules rule themselves in, rows follow.
  gsap.from(".doc-rule", {
    scaleX: 0,
    transformOrigin: "left center",
    duration: 0.8,
    ease: "power2.inOut",
    scrollTrigger: { trigger: ".doc", start: "top 70%" },
  });

  gsap.from(".doc-row, .doc-tasks li", {
    y: 8,
    duration: 0.4,
    stagger: 0.06,
    ease: "power2.out",
    scrollTrigger: { trigger: ".doc", start: "top 72%" },
  });

  gsap.from(".ledger tbody tr", {
    y: 10,
    duration: 0.4,
    stagger: 0.07,
    ease: "power2.out",
    scrollTrigger: { trigger: ".ledger", start: "top 78%" },
  });

  // Ink field follows the pointer too.
  const ink = document.querySelector<HTMLCanvasElement>("[data-ink]");
  const onInkMove = (event: PointerEvent) => {
    if (!ink) return;
    const box = ink.getBoundingClientRect();
    ink.dispatchEvent(
      new CustomEvent("ink:point", {
        detail: { x: event.clientX - box.left, y: event.clientY - box.top },
      }),
    );
  };
  addEventListener("pointermove", onInkMove, { passive: true });

  return () => {
    removeEventListener("scroll", progress);
    removeEventListener("pointermove", onInkMove);
    sectionObserver.disconnect();
    gsap.ticker.remove(tick);
    lenis.destroy();
    ScrollTrigger.getAll().forEach((trigger) => trigger.kill());
  };
}
