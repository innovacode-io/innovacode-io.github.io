<!-- docs-synced-at: ff42322 -->

# Testing guide

**When to read:** before adding or changing tests, or when a gate fails and you need to know what it checks.

## Runners and commands

| Level        | Runner                             | Command            | Where                                   |
| ------------ | ---------------------------------- | ------------------ | --------------------------------------- |
| Unit         | Vitest                             | `npm test`         | `tests/unit/*.test.ts`                  |
| E2E and a11y | Playwright, `@axe-core/playwright` | `npm run test:e2e` | `tests/e2e/*.spec.ts`                   |
| Performance  | Lighthouse CI                      | `npm run lhci`     | `lighthouserc.json`, `scripts/lhci.mjs` |
| Everything   |                                    | `npm run verify`   | Same order as CI                        |

## Playwright projects

| Project            | Device                  | Build                          |
| ------------------ | ----------------------- | ------------------------------ |
| `chromium-desktop` | Desktop Chrome 1440x900 | `dist/`, form id `testform123` |
| `mobile-chrome`    | Pixel 7 at 375x812      | `dist/`                        |
| `webkit`           | Desktop Safari 1440x900 | `dist/`                        |
| `no-form-id`       | Desktop Chrome          | `dist-nofs/`, no form id       |

`npm run test:e2e` builds both outputs and serves them with `scripts/serve-dist.mjs` (port 4321 for `dist/`). Locally Playwright reuses a server already listening on that port.

## What to test

- Tests first: write the failing test, then change the code.
- Behaviour through what the visitor sees: roles, names, visible text, layout boxes. Use `data-testid` only for decorative or non-semantic elements.
- Both locales when copy or layout changes.
- Desktop and mobile when layout changes; check that a desktop-only feature is off on touch and with reduced motion.
- Wait on state, not time: `expect.poll`, `data-*` state attributes, `Animation.finished`. No fixed sleeps.

## Guards and mocks

- `tests/e2e/formspree.ts`: import `test` from it in any spec that can submit the form. Its automatic fixture fails the test on an unmocked formspree.io request. Mock with `mockFormspree(page)`.
- `tests/e2e/analytics-mock.ts`: the same for Google (`mockAnalytics(page)`). No test may call Google.
- `tests/e2e/keyboard.ts`: keyboard helpers for focus tests.
- `tests/unit/docs.test.ts`: every npm script is documented in `AGENTS.md`, every router path exists, every relative link in the top-level docs resolves.
- `tests/unit/no-legacy.test.ts`: no Jekyll leftovers and no link to the old GitHub Pages host.

## Budgets

`tests/e2e/perf.spec.ts` (Chromium): first-load JS under 30 KB gzip, layout shift through the intro and consent banner ≤ 0.02, no request off the site origin before consent. Lighthouse budgets are in [AGENTS.md](../AGENTS.md#gates). A budget that cannot be met is reported with the measured value; never loosen it silently.

## Flaky or slow tests

- A stray server on port 4321 (for example a manual `serve-dist.mjs` for screenshots) is reused by Playwright and can serve the wrong build. Use another `PORT` for manual servers and stop them before running e2e.
- Canvas and animation tests depend on frame timing. Use time-based logic in the code and poll in the test. The aurora trail paint test runs on Chromium only ([background-effect.md](background-effect.md)).
- CI retries a failed e2e test once. A test that only passes on retry is a bug to fix, not to ignore.

## Related documentation

- [development-standards.md](development-standards.md)
- [code-review.md](code-review.md)
- [troubleshooting.md](troubleshooting.md)
