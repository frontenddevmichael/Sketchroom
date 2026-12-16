/** The mobile menu is a native dialog: focus trap, Escape and backdrop for free. */
import { startScroll, stopScroll } from "./smooth-scroll";

export function initMenu() {
  const dialog = document.querySelector<HTMLDialogElement>("[data-site-menu]");
  if (!dialog) return;

  const openers = [...document.querySelectorAll<HTMLButtonElement>("[data-menu-open]")];
  let returnTo: HTMLButtonElement | null = null;

  const open = (opener: HTMLButtonElement) => {
    returnTo = opener;
    opener.setAttribute("aria-expanded", "true");
    document.documentElement.classList.add("menu-open");
    stopScroll();
    dialog.showModal();
  };

  const close = () => {
    if (!dialog.open) return;
    dialog.close();
  };

  for (const opener of openers) {
    opener.addEventListener("click", () => open(opener));
  }

  for (const closer of dialog.querySelectorAll<HTMLElement>("[data-menu-close]")) {
    closer.addEventListener("click", close);
  }

  for (const link of dialog.querySelectorAll<HTMLAnchorElement>("a[href]")) {
    link.addEventListener("click", close);
  }

  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) close();
  });

  dialog.addEventListener("close", () => {
    document.documentElement.classList.remove("menu-open");
    startScroll();
    for (const opener of openers) opener.setAttribute("aria-expanded", "false");
    returnTo?.focus();
  });
}
