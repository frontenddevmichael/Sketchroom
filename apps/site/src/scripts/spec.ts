/**
 * The spec plate is real output: copy and download use the full Markdown that
 * the build compiled, not the excerpt on screen.
 */
export function initSpec() {
  const source = document.querySelector<HTMLTemplateElement>("[data-spec-source]");
  const text = source?.content.textContent ?? "";
  if (!text) return;

  const status = document.querySelector<HTMLElement>("[data-spec-status]");
  const copy = document.querySelector<HTMLButtonElement>("[data-spec-copy]");
  const download = document.querySelector<HTMLButtonElement>("[data-spec-download]");

  copy?.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(text);
      if (status) status.textContent = "Copied. Full SPEC.md is on your clipboard.";
    } catch {
      if (status) status.textContent = "Copy failed. Use Download instead.";
    }
  });

  download?.addEventListener("click", () => {
    const blob = new Blob([text], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "SPEC.md";
    anchor.click();
    URL.revokeObjectURL(url);
    if (status) status.textContent = "Downloaded SPEC.md.";
  });
}
