import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";

/**
 * Sheet chrome: the scroll hairline, the mobile index sheet, the index links
 * that follow the chapter in view, and smooth scrolling. The storyline itself
 * lives in `story.ts` (WebGL) and `index.astro` (chapters).
 */
export function initSheet(): () => void {
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const root = document.documentElement;

  // 1. Sheet progress hairline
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

  if (reduceMotion) {
    return () => {
      removeEventListener("scroll", progress);
      sectionObserver.disconnect();
      dialog?.close();
    };
  }

  // 4. Smooth scroll stays wired to the scroll-driven shader.
  gsap.registerPlugin(ScrollTrigger);
  const lenis = new Lenis({ autoRaf: false, anchors: true });
  lenis.on("scroll", ScrollTrigger.update);
  const tick = (time: number) => lenis.raf(time * 1000);
  gsap.ticker.add(tick);
  gsap.ticker.lagSmoothing(0);

  return () => {
    removeEventListener("scroll", progress);
    sectionObserver.disconnect();
    gsap.ticker.remove(tick);
    lenis.destroy();
    ScrollTrigger.getAll().forEach((trigger) => trigger.kill());
  };
}
