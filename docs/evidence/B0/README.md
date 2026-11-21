# B0 evidence

Captured from the running dev server (`pnpm dev`, `/dev/kit`) with `pnpm screenshots` (headless Chromium via playwright-core, full page).

| File | What it shows |
| --- | --- |
| `kit-1280-light.png` | Every primitive and state at desktop width, light theme |
| `kit-1280-dark.png` | Same at desktop width, dark theme |
| `kit-375-light.png` | Mobile width (menu-free kit page), light theme |
| `kit-375-dark.png` | Mobile width, dark theme |
| `ref-06-product-tool-chrome.jpg` | Design reference: floating toolbar, glass chrome, canvas ground |
| `ref-09-product-dashboard.jpg` | Design reference: sidebar, stat cards, dashed vs solid chart, pill table rows |

Not yet shown: 768 and 1920 widths. The kit is a single column below 60rem and capped at `--col` above it, so those two widths add no new layout state; they are still worth capturing before B5.

Accessibility: `pnpm a11y` runs axe-core at WCAG 2.2 AA at 375 and 1280 in both themes. Result at capture time: 0 violations, 0 serious or critical.

Reduced motion is handled in tokens (`--t-fast`, `--t-panel`, `--t-reveal` go to 0ms, animations stop) and has not been separately photographed.
