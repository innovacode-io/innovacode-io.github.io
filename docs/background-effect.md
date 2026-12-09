# Background effect: aurora trail

Desktop only. Mouse moves leave soft glows in the Aurora colours (blue, teal, amber, red, the tokens `--color-aurora-*` in `@theme`) that spread and fade behind the content. Chosen from three options (grid warp, spotlight grid, aurora trail); it matches the Aurora intro ([intro-animation.md](intro-animation.md)).

## How it works

- [src/components/AuroraTrail.astro](../src/components/AuroraTrail.astro) renders `<canvas class="aurora-trail" aria-hidden="true">` first in the home body and loads the script. `.aurora-trail` in [src/styles/global.css](../src/styles/global.css): `position: fixed`, `inset: 0`, `z-index: -1`, `pointer-events: none`, `mix-blend-mode: var(--trail-blend)`, so it sits above the page grid and below every section; cards and the header cover it.
- [src/scripts/aurora-trail.ts](../src/scripts/aurora-trail.ts) starts only when `(hover: hover) and (pointer: fine)` matches and `prefers-reduced-motion: reduce` does not (`shouldEnableTrail`), then sets `data-active="true"` on the canvas. It listens to `pointermove` (mouse only, passive) and `resize` on `window`.
- Each mouse move adds a point at life 1 (`addPoint`, at most 60 points). Life fades by 0.97 per 60 Hz frame, measured by elapsed time (`decayTrail(trail, elapsedMs)`, step capped at 100 ms), so the fade lasts about 2 s at any refresh rate; points under 0.02 are dropped Each point is a radial gradient of radius 70 + (1 − life) × 150 px, alpha `--trail-opacity` (0.11) × life, drawn with `--trail-composite`; the colour changes every 6 points. Pure helpers: [src/lib/aurora-trail.ts](../src/lib/aurora-trail.ts).
- The frame loop runs only while points remain: a still mouse costs nothing. The canvas uses CSS pixels (no device-pixel-ratio scaling: the glows are soft).
- Colours are read from the theme tokens at start (`hexToRgb`); no colour lives in the script.

## Off

Touch screens, reduced motion, JS disabled: the canvas stays empty and transparent; nothing else changes.

## Tests

- Unit: [tests/unit/aurora-trail.test.ts](../tests/unit/aurora-trail.test.ts) (enable rule, point cap, decay, colour parsing).
- E2E: [tests/e2e/aurora-trail.spec.ts](../tests/e2e/aurora-trail.spec.ts) (decorative fixed canvas; desktop paints on mouse move and fades to empty; off on mobile and with reduced motion).

## Per theme

Each theme sets the trail's look in `--trail-*` custom properties ([src/styles/global.css](../src/styles/global.css), [theme.md](theme.md)). `trailTheme` in [src/lib/aurora-trail.ts](../src/lib/aurora-trail.ts) reads them each time a new trail starts, so a theme switch applies to the next mouse move.

| Theme | Colours                                 | Canvas composite | Peak alpha | CSS blend  |
| ----- | --------------------------------------- | ---------------- | ---------- | ---------- |
| Dark  | the Aurora palette (`--color-aurora-*`) | `lighter`        | 0.11       | `screen`   |
| Light | deeper tones (blue, teal, amber, red)   | `source-over`    | 0.11       | `multiply` |

Added light turns white where glows overlap, and white disappears under `multiply` on the pale ground, so the light theme paints the colours instead.
