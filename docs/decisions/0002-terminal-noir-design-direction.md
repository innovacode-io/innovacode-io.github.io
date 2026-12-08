# 0002. Use the Terminal Noir design direction, with Editorial pills and Aurora accents

- Status: accepted
- Date: 2026-12-07
- Deciders: owner

## Context

The owner wanted a dark, modern look based on the existing logo, with a "wow" intro. Three full-page mockups were built and compared: A "Terminal Noir" (near-black, faint grid, mono labels, teal accent), B "Editorial Dark" (large display type, pill buttons) and C "Aurora" (glows in the old pulse-bar colours red, blue, amber and teal).

## Decision

Direction A is the base: near-black background with a grid, Space Grotesk and JetBrains Mono, mono section labels (`// services`), teal accent. Two elements came from the other directions later: the pill buttons of B (hover lift and press on click), and the Aurora gradient bar and light burst of C in the hero intro, plus the desktop aurora trail background ([0012](0012-desktop-aurora-trail.md)). The header shows the logo artwork without animation.

## Alternatives considered

| Option                 | Why not                                                                             |
| ---------------------- | ----------------------------------------------------------------------------------- |
| Direction B as a whole | Calmer, but less engineering identity.                                              |
| Direction C as a whole | Glass cards and constant glows cost contrast and performance; kept as accents only. |

## Consequences

- Tokens live in `@theme` in `src/styles/global.css`; new colours go there first.
- The Aurora colours are tokens (`--color-aurora-*`) shared by the intro and the trail.

## Revisit when

A rebrand, or a new logo.
