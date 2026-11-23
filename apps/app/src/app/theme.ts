/**
 * Theme preference shared by the shell and the auth screen: URL override for
 * evidence runs, then the stored choice, then the system preference.
 */
export function applyTheme() {
  const requested = new URLSearchParams(window.location.search).get("theme");
  const stored = localStorage.getItem("sr-theme");
  const preference = requested === "dark" || requested === "light" ? requested : stored;
  const dark =
    preference === "dark" ||
    (preference !== "light" && matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  document.documentElement.style.colorScheme = dark ? "dark" : "light";
}
