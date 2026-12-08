<!-- docs-synced-at: ff42322 -->

# Code review standards

**When to read:** while implementing any change (these are build constraints, like the linter) and when reviewing one.

## Severity

| Level | Meaning                                                                                                             | Action                   |
| ----- | ------------------------------------------------------------------------------------------------------------------- | ------------------------ |
| P0    | Security, broken build or deploy, data sent before consent, a third-party call from tests, wrong copy in production | Do not push to `main`.   |
| P1    | Wrong behaviour on a real path, a changed behaviour without a test, a locale missing, a stale doc                   | Fix before pushing.      |
| P2    | Naming, duplication, style the tooling does not catch                                                               | Fix or note a follow-up. |

## Checklist

1. **Works and is verified:** a test covers the changed behaviour and `npm run verify` is green.
2. **Both locales:** copy exists in `en` and `pt-br`; layout checked at 375px and 1440px.
3. **Accessibility:** names, focus order, visible focus, contrast; axe stays at zero serious or critical issues.
4. **Budgets:** no new first-load JavaScript without a reason; Lighthouse budgets hold.
5. **Privacy and CSP:** nothing leaves the site origin before consent; any new origin is in `buildCsp` with a test; no inline script or style.
6. **Unhappy paths:** remote calls handle failure and timeout; the page works without JavaScript.
7. **Support files:** the area doc, the [router](README.md), `AGENTS.md` and a [decision record](decisions/README.md) when a boundary, dependency, service or convention changes.
8. **Positioning:** no invented claims; the country, never the city or state.

## Comment format

`[P0|P1|P2] <file:line> <what is wrong> → <what to do instead>`. One finding per comment.

## Known failure modes

- A JSON-LD shape change (for example `logo` from a URL to an `ImageObject`) breaks assertions in `tests/e2e/seo.spec.ts`; update the test in the same change.
- Header content wider than 375px wraps the header on mobile; check the longest Portuguese label.
- Frame-based animation decay behaves differently on 120 Hz screens and slow CI runners; decay by elapsed time.
