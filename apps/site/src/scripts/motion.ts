/**
 * Scroll and pointer motion. Everything is transform/opacity (plus one stroke
 * draw), and every path has a final state for reduced motion.
 */

const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

function watch(selector: string, onEnter: (element: Element) => void, rootMargin = "0% 0% -12% 0%") {
  const items = [...document.querySelectorAll(selector)];
  if (items.length === 0) return;
  if (!("IntersectionObserver" in window)) {
    for (const item of items) onEnter(item);
    return;
  }
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        onEnter(entry.target);
        observer.unobserve(entry.target);
      }
    },
    { rootMargin, threshold: 0.12 },
  );
  for (const item of items) observer.observe(item);
}

function revealAll() {
  for (const item of document.querySelectorAll("[data-reveal]")) item.classList.add("is-in");
  for (const item of document.querySelectorAll("[data-type-lines]")) item.classList.add("is-typed");
  for (const item of document.querySelectorAll("[data-draw]")) item.classList.add("is-drawn");
}

function initBand() {
  const band = document.querySelector<HTMLElement>("[data-state-band]");
  if (!band) return null;

  if (reduced()) {
    band.style.setProperty("--p", "1");
    band.dataset.phase = "committed";
    return null;
  }

  return () => {
    const total = band.offsetHeight - window.innerHeight;
    const rect = band.getBoundingClientRect();
    const progress = total > 0 ? Math.min(1, Math.max(0, -rect.top / total)) : 1;
    band.style.setProperty("--p", progress.toFixed(4));
    band.dataset.phase = progress > 0.55 ? "committed" : "proposed";
  };
}

function initNav(paintBand: () => void) {
  const nav = document.querySelector<HTMLElement>("[data-nav]");
  if (!nav) return;
  let lastY = window.scrollY;

  const paint = () => {
    const y = window.scrollY;
    nav.classList.toggle("is-stuck", y > 12);
    const menuOpen = document.documentElement.classList.contains("menu-open");
    const focused = nav.contains(document.activeElement);
    if (menuOpen || focused || y < 560) {
      nav.classList.remove("is-hidden");
    } else if (y > lastY + 4) {
      nav.classList.add("is-hidden");
    } else if (y < lastY - 4) {
      nav.classList.remove("is-hidden");
    }
    lastY = y;
    paintBand();
  };

  let queued = false;
  const request = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      paint();
    });
  };

  window.addEventListener("scroll", request, { passive: true });
  window.addEventListener("resize", request);
  nav.addEventListener("focusin", () => nav.classList.remove("is-hidden"));
  paint();
}

function initParallax() {
  const scene = document.querySelector<HTMLElement>("[data-parallax-scene]");
  if (!scene || reduced() || !matchMedia("(pointer: fine)").matches) return;

  let queued = false;
  let x = 0;
  let y = 0;

  const paint = () => {
    queued = false;
    scene.style.setProperty("--px", x.toFixed(3));
    scene.style.setProperty("--py", y.toFixed(3));
  };

  scene.addEventListener("pointermove", (event) => {
    const rect = scene.getBoundingClientRect();
    x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    y = ((event.clientY - rect.top) / rect.height) * 2 - 1;
    if (!queued) {
      queued = true;
      requestAnimationFrame(paint);
    }
  });

  scene.addEventListener("pointerleave", () => {
    x = 0;
    y = 0;
    if (!queued) {
      queued = true;
      requestAnimationFrame(paint);
    }
  });
}

export function initMotion() {
  if (reduced()) {
    document.documentElement.classList.remove("has-motion");
    revealAll();
  } else {
    watch("[data-reveal]", (element) => element.classList.add("is-in"));
    watch("[data-type-lines]", (element) => element.classList.add("is-typed"), "0% 0% -18% 0%");
    watch("[data-draw]", (element) => element.classList.add("is-drawn"), "0% 0% -8% 0%");
    initParallax();
  }

  const paintBand = initBand();
  initNav(paintBand ?? (() => {}));
  paintBand?.();

  const query = matchMedia("(prefers-reduced-motion: reduce)");
  query.addEventListener("change", () => {
    if (!query.matches) return;
    document.documentElement.classList.remove("has-motion");
    revealAll();
    const band = document.querySelector<HTMLElement>("[data-state-band]");
    if (band) {
      band.style.setProperty("--p", "1");
      band.dataset.phase = "committed";
    }
  });
}
