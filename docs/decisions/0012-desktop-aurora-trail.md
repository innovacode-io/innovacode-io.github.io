# 0012. Add a desktop-only aurora trail background with a time-based fade

- Status: accepted
- Date: 2026-12-08
- Deciders: owner

## Context

The owner wanted a background effect that follows the mouse on desktop. Three options were prototyped: grid warp, spotlight grid and aurora trail.

## Decision

The aurora trail: a fixed canvas behind the content draws soft glows in the Aurora tokens where the mouse moves; they fade by elapsed time. It runs only with a fine pointer and hover, not with reduced motion, and its animation loop stops when the trail is empty. Contract: [background-effect.md](../background-effect.md).

## Alternatives considered

| Option           | Why not                                                                |
| ---------------- | ---------------------------------------------------------------------- |
| Grid warp        | Distorts the grid the design relies on.                                |
| Spotlight grid   | Less distinctive.                                                      |
| Frame-based fade | Fades twice as fast on 120 Hz screens and too slowly on slow machines. |

## Consequences

- The second exception to "sections ship no JavaScript".
- The paint test runs on Chromium only; WebKit keeps the structure checks.

## Revisit when

Lighthouse or interaction metrics drop on desktop, or the owner changes the design.
