# Intro animation

Contract for the hero logo intro. Code and tests are listed in the router in [docs/README.md](README.md).

## Design direction A: "Terminal Noir"

- Background near-black `#07090b` with a faint 64px grid.
- Accent teal `#19c2c2`.
- Type: Space Grotesk (headings, body), JetBrains Mono (terminal lines, labels).
- The hero shows the logo inside a terminal-window card:
  - prompt line above the logo: `$ innovacode --init`
  - status line below the logo: `✓ ready · AI engineering · forward deployed · delivery` (`intro.status` in [src/i18n/ui.ts](../src/i18n/ui.ts); Portuguese on `/pt-br/`, [docs/i18n.md](i18n.md))
- The hero logo uses the Aurora treatment from direction C: the bar under the `Λ` is a gradient of the old pulse-bar colours (`--color-aurora-red`, `-blue`, `-amber`, `-teal` in `@theme`, `#intro-aurora` in `Logo.astro`), and a radial glow (`.intro-burst`, a circle behind the brackets) bursts and settles at opacity 0.18. The header shows the same artwork as a static, decorative mark (`Logo variant="mark"`, teal bar, thickened strokes); the link around it is named `InnovaCode`.
- The headline and CTA are never hidden. The intro sits inside the hero; it is not a full-screen overlay.

## Animation

Logo SVG viewBox: `150 280 2690 430` (source: `src/assets/logo.svg`). CSS px in transforms on SVG children are user units.

Times are from the moment the controller swaps `intro-pending` for `intro-playing`.

| Time       | What happens                                                                                                                                                                                      |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 0 – 0.8s   | Teal cursor block (`x 1466 y 330 w 44 h 330`) blinks 3 × 0.3s (`steps(1)`), then fades out over 0.2s from 0.9s.                                                                                   |
| 0 – 0.8s   | Brackets closed at the centre: `<` at `translateX(1100px)`, `>` at `translateX(-1100px)`. Wordmark hidden.                                                                                        |
| 0.8 – 1.9s | Brackets slide to their final positions: `intro-open` / `intro-close`, 1.1s, `cubic-bezier(.7,0,.2,1)`, delay 0.8s.                                                                               |
| 0.9 – 1.9s | Wordmark (`Innov`, `Λ` with accent bar, `Code/`) reveals from the centre: `intro-reveal`, `clip-path: inset(0 50% 0 50%)` → `inset(0)`, opacity 0 → 1, 1s, delay 0.9s, `cubic-bezier(.6,0,.2,1)`. |
| 0.2 – 1.9s | Burst glow behind the logo: `intro-burst`, 1.7s ease-out, scale 0.15 → 0.25 → 1.25 → 1, opacity 0.9 → 1 → 0.45 → 0.18. Pending state: opacity 0. Reduced motion: settled (0.18).                  |
| ~1.9s      | All animations finished; the controller sets `done`. Hard safety timeout: 2.5s after start.                                                                                                       |

Deviation from the approved mockup (brackets from 0.9s, wordmark from 1.15s, ending 2.15s): every delay is shifted earlier so the timeline ends at 1.9s. CSS animations start on the frame after the class swap (measured +0.1s on mobile emulation), so this keeps `done` within the 2s budget. The budget is tested on the declared timeline (every intro animation's `endTime` ≤ 2000ms); wall-clock checks are loose because parallel test workers delay frames.

## States

`pending → playing → done`, exposed as `data-intro-state` on `<html>`.

- `pending`: set by the boot snippet before first paint, together with the `intro-pending` class. Closed brackets, hidden wordmark, visible cursor; no animation yet. If the controller never starts (module blocked or failed to load), the boot snippet's fallback goes straight to `done` after 3s.
- `playing`: the controller replaced `intro-pending` with `intro-playing` (which starts the CSS keyframes), set the `ic:intro` session flag and registered the skip listeners.
- `done`: final layout; both classes removed, listeners removed.

The closed-state rules exist only under `html.intro-pending` / `html.intro-playing`, which only scripts add. Without JS the logo renders in its final state. Only pages that pass `intro` to `BaseLayout` get the boot snippet (the home pages, `/` and `/pt-br/`, which share the `ic:intro` flag); the controller ships with `LogoIntro`.

## Decision table

| Condition                                                                      | Result                           |
| ------------------------------------------------------------------------------ | -------------------------------- |
| `prefers-reduced-motion: reduce`                                               | `done` immediately, no animation |
| Already played this session (`sessionStorage` key `ic:intro`) and not a reload | `done` immediately               |
| Reload (performance navigation type `reload`)                                  | Play again                       |
| JS disabled                                                                    | Final state (no `intro-pending`) |
| Controller module blocked or failed (still `pending` at 3s)                    | `done` via the boot fallback     |
| Otherwise                                                                      | Play, then set `ic:intro`        |

Skip triggers: `keydown`, `pointerdown`, `wheel`, `touchstart` on `window` (once, passive) call `finish()` on every intro animation, so `done` follows within a frame.

`sessionStorage` that throws counts as "not played": the intro plays and the flag is not saved.

`@media (prefers-reduced-motion: reduce)` in `src/styles/intro.css` also cancels the animations and closed state, as a second guard.

## Boot snippet

- `INTRO_BOOT_SNIPPET` in `src/lib/intro.ts`, inlined in `<head>` by `BaseLayout` with `<script is:inline set:html>`. Under 600 bytes; with the theme boot snippet ([theme.md](theme.md)), one of the two inline scripts allowed.
- Mirrors `shouldPlayIntro`: if motion is allowed and either the page was reloaded (`performance.getEntriesByType('navigation')[0].type === 'reload'`) or `sessionStorage` lacks `ic:intro`, it adds `intro-pending` and `data-intro-state="pending"`; otherwise `data-intro-state="done"`.
- Fallback: when it adds `intro-pending` it also sets a `setTimeout` of `INTRO_FALLBACK_MS` (3000ms). If `<html>` still has `intro-pending` then, it removes the class and sets `data-intro-state="done"`, so a blocked or failed controller never leaves the logo hidden. It acts only on `intro-pending`: once the controller has swapped it for `intro-playing`, the timer does nothing. A controller that loads after the fallback sees no `intro-pending` and just marks `done`.
- Its SHA-256 hash goes into the CSP: `buildCsp` in [src/lib/csp.ts](../src/lib/csp.ts) hashes `INTRO_BOOT_SNIPPET` at build time ([docs/seo-analytics.md](seo-analytics.md)). The CSP meta sits before it in `<head>`.

## Files

- `src/components/Logo.astro`: inline logo SVG, one accessible name (`role="img"`, `aria-label="InnovaCode"`), decorative `aria-hidden` groups, `currentColor` fills.
- `src/components/LogoIntro.astro`: terminal card (`~/innovacode — zsh`, prompt, logo, status line) and the controller script (bundled by Astro as an external module). The title bar, prompt and status line are decorative (`aria-hidden="true"`); the logo is the only element exposed to assistive tech.
- `src/lib/intro.ts`: `INTRO_KEY`, `shouldPlayIntro`, `INTRO_FALLBACK_MS`, `INTRO_BOOT_SNIPPET`.
- `src/scripts/intro-controller.ts`: `runIntro()`: class swap, session flag, skip triggers, 2.5s safety timeout.
- `src/styles/intro.css`: closed state, keyframes, cursor visibility, reduced-motion guard.

## Test ids

| `data-testid`   | Element           |
| --------------- | ----------------- |
| `intro-logo`    | Logo SVG root     |
| `intro-cursor`  | Teal cursor block |
| `bracket-open`  | `<` bracket group |
| `bracket-close` | `>` bracket group |
| `wordmark`      | Wordmark group    |

CSS hooks: `.intro-logo`, `.intro-bracket-open`, `.intro-bracket-close`, `.intro-wordmark`, `.intro-cursor`.

## Tests

- Unit (`tests/unit/intro.test.ts`): `shouldPlayIntro` truth table; boot snippet parses, uses `ic:intro`, stays under 600 bytes, and sets the right class/state against a fake `document`, `matchMedia`, `sessionStorage` (including storage that throws) and navigation entry (reload plays again; back and forward or a missing entry do not); with fake timers, the 3s fallback moves `pending` to `done`, leaves a `playing` intro alone and is not scheduled when the intro is skipped at boot.
- E2E (`tests/e2e/intro.spec.ts`), on `chromium-desktop`, `mobile-chrome` and `webkit`:
  - first visit goes `pending → playing → done`, the declared timeline ends by 2s, wall clock done ≤ 3.5s after navigation and ≤ 2.6s after start; final bracket and wordmark boxes match the reduced-motion layout within 1px; wordmark unclipped and opaque; cursor hidden;
  - paused mid-animation, the bracket gap is smaller than the final gap;
  - h1 and "Start a project" are visible and in the viewport while `playing`;
  - reduced motion is `done` at DOMContentLoaded with no intro animations;
  - a reload in the same session plays again (`pending → playing → done`);
  - switching language in the same session is `done` with no intro animations;
  - `keydown`, `pointerdown` and `wheel` right after `playing` reach `done` less than 1s after the trigger and before the ~1.9s natural end (waits up to 1s);
  - with the controller chunk blocked (`page.route('**/_astro/LogoIntro*')`), the page goes `pending → done` within 4s and lands on the final bracket and wordmark boxes;
  - JS disabled renders the final layout;
  - exactly one `img` named "InnovaCode" and one h1.
- `tests/e2e/a11y.spec.ts` finishes the intro before running axe.
