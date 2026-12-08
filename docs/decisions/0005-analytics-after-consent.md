# 0005. Load Google Analytics 4 only after consent

- Status: accepted
- Date: 2026-12-07
- Deciders: owner

## Context

The previous site used Google Analytics. Visitors in Brazil and Europe expect consent before tracking, and the performance budget forbids third-party requests on first load.

## Decision

Keep GA4 (`site.analyticsId`) but load `gtag.js` only after the visitor accepts in the consent banner. The choice is stored in `localStorage` (`ic:consent`); decline expires Google cookies and disables sending. Google Signals and ad personalisation are off. Contract: [seo-analytics.md](../seo-analytics.md#analytics-consent).

## Alternatives considered

| Option                   | Why not                                                          |
| ------------------------ | ---------------------------------------------------------------- |
| Cloudflare Web Analytics | Cookieless and no banner, but the owner already had GA4 history. |
| No analytics             | The owner wants visit numbers.                                   |

## Consequences

- No request leaves the site origin before consent; a perf test checks it.
- Linking GA4 to Google Ads would need new CSP origins and new consent copy.

## Revisit when

The banner hurts conversion, or a cookieless tool covers what the owner needs.
