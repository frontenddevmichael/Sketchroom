import gsap from "gsap";

export function initIntro(): void {
  const veil = document.querySelector<HTMLElement>(".sr-intro-veil");
  if (!veil) return;

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const hasVisited = Boolean(sessionStorage.getItem("sr_intro_seen"));

  if (reduceMotion || hasVisited) {
    veil.style.display = "none";
    return;
  }

  sessionStorage.setItem("sr_intro_seen", "1");

  const solidPaths = veil.querySelectorAll<SVGPathElement>(".sr-intro-solid");
  const dashPath = veil.querySelector<SVGPathElement>(".sr-intro-dash");
  const dot = veil.querySelector<SVGCircleElement>(".sr-intro-dot");

  const tl = gsap.timeline({
    onComplete: () => {
      veil.style.display = "none";
    },
  });

  // Solid edges draw in (0 -> 400ms)
  tl.fromTo(
    solidPaths,
    { strokeDasharray: 80, strokeDashoffset: 80 },
    { strokeDashoffset: 0, duration: 0.45, ease: "power2.out", stagger: 0.04 }
  );

  // Dashed edge draws in next (400ms -> 700ms)
  if (dashPath) {
    tl.fromTo(
      dashPath,
      { opacity: 0 },
      { opacity: 1, duration: 0.25, ease: "power1.inOut" },
      "-=0.1"
    );
  }

  // Terminal dot settles (700ms)
  if (dot) {
    tl.fromTo(
      dot,
      { scale: 0, transformOrigin: "center" },
      { scale: 1, duration: 0.15, ease: "back.out(2)" }
    );
  }

  // Clip-path wipe expands outward from the center cube mark (under 1.2s total)
  tl.to(veil, {
    clipPath: "circle(150% at 50% 50%)",
    duration: 0.45,
    ease: "power3.inOut",
  });
}
