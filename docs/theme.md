# Theme: light and dark

The site has a dark theme (the original Terminal Noir) and a light theme with the same layout: a pale
grid, white surfaces and a darker teal that keeps WCAG AA contrast. The visitor's choice wins; without
one, the system setting decides. Same behaviour, timing and animation as willmendesneto.dev, so both
sites feel related. Decision: [decisions/0014-light-and-dark-theme.md](decisions/0014-light-and-dark-theme.md).

## How it works

1. `THEME_BOOT_SNIPPET` ([src/lib/theme.ts](../src/lib/theme.ts)) runs inline in `<head>` on every page, before the first paint. It reads `localStorage['ic:theme']`; when it is not `light` or `dark`, it uses `prefers-color-scheme`. It sets `data-theme` on `<html>`, so the page never flashes the wrong theme.
2. The CSP allows it by its SHA-256 hash, next to the intro snippet's (`buildCsp({ bootSnippets })` in [src/lib/csp.ts](../src/lib/csp.ts)). An edit to the snippet changes the hash at build time.
3. Tokens: `@theme` in [src/styles/global.css](../src/styles/global.css) holds the dark values; `:root[data-theme='light']` overrides the same `--color-*` variables. Without JavaScript, a `prefers-color-scheme: light` block applies the light values while `data-theme` is missing. Components keep using token classes only.
4. The toggle ([src/components/ThemeToggle.astro](../src/components/ThemeToggle.astro)) sits in the header on every screen: after the language switch on desktop, and on the first row between the wordmark and "Book a call" on phones, where the second row has no room. To fit at 360px, phones get a smaller wordmark (16px high), 13px button type and 8px gaps on that row. It renders with `visibility: hidden`, its space kept, so showing it shifts no layout. [src/scripts/theme-toggle.ts](../src/scripts/theme-toggle.ts) shows it, flips the theme, saves the choice and sets its `aria-label` from `data-label-light` / `data-label-dark` (`theme.toLight`, `theme.toDark` in [src/i18n/ui.ts](../src/i18n/ui.ts)). It follows system changes while no choice is saved. The icon shows the theme you would switch to (sun in dark, moon in light).
5. A click crossfades the change: the script puts `.theme-fading` on `<html>` for `THEME_FADE_MS` (450 ms) plus a 50 ms margin. While it is there, `global.css` transitions background, text, border, fill, stroke and shadow colours on every element, and the new icon turns in (rotate and scale, slight overshoot). The class then goes away, so hover transitions keep their own timing. With `prefers-reduced-motion: reduce` the theme flips instantly. The first paint and a change of the system setting never fade.
6. The aurora trail reads its look from `--trail-*` per theme ([background-effect.md](background-effect.md)). `<meta name="theme-color">` has one value per system theme (`#07090b`, `#f6f8f9`).

## Light tokens

| Token                                            | Light                                      |
| ------------------------------------------------ | ------------------------------------------ |
| `bg`, `surface`, `surface-2`, `grid`             | `#f6f8f9`, `#ffffff`, `#f0f4f6`, `#e9eef1` |
| `line`, `line-soft`, `line-strong`, `line-field` | `#d6dee2`, `#e3e9ec`, `#b9c5cb`, `#7d8b92` |
| `ink`, `ink-2`, `muted`                          | `#0b1114`, `#33424a`, `#56656d`            |
| `accent`, `accent-hover`, `focus`                | `#0a7676`, `#075c5c`, `#0a7676`            |
| `danger`                                         | `#b3261e`                                  |

The intro keeps the Aurora colours in both themes; they are decorative and the final logo uses `accent`.

## Tests

- Unit: [tests/unit/theme.test.ts](../tests/unit/theme.test.ts) (stored choice wins, system fallback, invalid value, the boot snippet matches `resolveTheme`, blocked storage, size under 600 bytes, fade length equal in script and CSS); [tests/unit/csp.test.ts](../tests/unit/csp.test.ts) (both hashes).
- E2E: [tests/e2e/theme.spec.ts](../tests/e2e/theme.spec.ts) (system theme, no flash, one header toggle on desktop and phones, toggle and memory across locales, 450 ms crossfade, reduced motion, no JavaScript); [tests/e2e/a11y.spec.ts](../tests/e2e/a11y.spec.ts) runs axe and the contrast check in both themes.
