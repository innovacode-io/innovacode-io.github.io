# 0003. Animate the logo intro with CSS keyframes and a hashed boot snippet

- Status: accepted
- Date: 2026-12-07
- Deciders: owner

## Context

The intro opens the closed `<` `>` brackets of the logo to reveal "InnovaCode". It must not block the first paint, must not flash, must respect reduced motion and must stay inside the 30 KB JavaScript budget.

## Decision

CSS keyframes under `html.intro-pending` and `html.intro-playing`, started by a small module (`src/scripts/intro-controller.ts`). A boot snippet under 600 bytes (`INTRO_BOOT_SNIPPET`) runs inline before the first paint to add `intro-pending`; its SHA-256 hash goes into the CSP. The intro plays once per session (`sessionStorage` key `ic:intro`; since 2026-12-09 also on every reload, see [intro-animation.md](../intro-animation.md)), skips on key, click, tap or scroll, and ends within 2 s. Contract: [intro-animation.md](../intro-animation.md).

## Alternatives considered

| Option                            | Why not                                       |
| --------------------------------- | --------------------------------------------- |
| GSAP or another animation library | Extra JavaScript for three animated elements. |
| A blocking full-screen overlay    | Delays the headline and the CTA; bad for LCP. |

## Consequences

- The boot snippet is the only inline script; changing it changes its CSP hash automatically.
- Timings are tested through `document.getAnimations()`.

## Revisit when

The intro needs sequencing that CSS cannot express, or the budget grows.
