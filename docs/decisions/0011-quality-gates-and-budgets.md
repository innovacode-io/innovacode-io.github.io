# 0011. Gate every deploy on the full test suite and performance budgets

- Status: accepted
- Date: 2026-12-07
- Deciders: owner

## Context

One person maintains the site, often with coding agents. Regressions in accessibility, performance, privacy or copy must be caught before they reach the live site.

## Decision

`npm run verify` runs lint, format, agents sync check, types, Vitest, build, Playwright (Chromium desktop, mobile Chrome, WebKit, no-form-id build, with axe) and Lighthouse CI. `deploy.yml` calls `ci.yml` first; only `main` deploys. Budgets: performance ≥ 0.9 (error), accessibility 1, SEO 1, LCP ≤ 2 s, CLS ≤ 0.02, JavaScript ≤ 30 KB gzip. The owner pushes verified changes straight to `main`.

## Alternatives considered

| Option                       | Why not                                                      |
| ---------------------------- | ------------------------------------------------------------ |
| Unit tests only              | Most risk is in layout, accessibility and third-party calls. |
| Lighthouse as a warning only | Budgets drift silently.                                      |

## Consequences

- A deploy takes about 10 minutes.
- A budget that cannot be met is reported with the measured value, never loosened silently.

## Revisit when

CI time becomes a bottleneck, or a gate is flaky more than once.
