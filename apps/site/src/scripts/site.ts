import { initDemo } from "./demo";
import { initMenu } from "./nav";
import { initMotion } from "./motion";
import { initPixelField } from "./pixel-field";
import { initSpec } from "./spec";
import { initSmoothScroll } from "./smooth-scroll";
import { initTheme } from "./theme";

/** One entry point; each part is optional on the page it runs on. */
export function init() {
  initTheme();
  initSmoothScroll();
  initMenu();
  initMotion();
  initDemo();
  initSpec();

  const field = document.querySelector<HTMLCanvasElement>("[data-pixel-field]");
  if (field) initPixelField(field);
}
