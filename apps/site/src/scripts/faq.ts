export function initFaq(): () => void {
  const rows = document.querySelectorAll<HTMLElement>(".sr-faq-row");
  const cleanups: (() => void)[] = [];

  rows.forEach((row) => {
    const trigger = row.querySelector<HTMLButtonElement>(".sr-faq-trigger");
    if (!trigger) return;

    const toggle = () => {
      const isOpen = row.classList.contains("sr-faq-open");
      // Close other rows
      rows.forEach((r) => r.classList.remove("sr-faq-open"));
      if (!isOpen) {
        row.classList.add("sr-faq-open");
        trigger.setAttribute("aria-expanded", "true");
      } else {
        trigger.setAttribute("aria-expanded", "false");
      }
    };

    trigger.addEventListener("click", toggle);
    cleanups.push(() => trigger.removeEventListener("click", toggle));
  });

  return () => {
    cleanups.forEach((c) => c());
  };
}
