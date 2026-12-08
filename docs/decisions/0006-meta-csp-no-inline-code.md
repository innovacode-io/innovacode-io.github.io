# 0006. Enforce a meta Content Security Policy with no inline code

- Status: accepted
- Date: 2026-12-07
- Deciders: owner

## Context

GitHub Pages cannot send HTTP headers, but the site loads third-party code (GA4 after consent) and posts to a third party (Formspree).

## Decision

A strict CSP in a `<meta>` tag, first in `<head>`, built by `buildCsp` in `src/lib/csp.ts`: `default-src 'self'`, only the intro boot snippet hash for inline script, `style-src 'self'`, and explicit Google and Formspree origins. Astro inlines nothing (`inlineStylesheets: 'never'`). Fonts are self-hosted with Fontsource, so no font origin is needed.

## Alternatives considered

| Option                                     | Why not                              |
| ------------------------------------------ | ------------------------------------ |
| No CSP                                     | No defence against injected scripts. |
| A proxy in front of Pages for real headers | A second provider and cost.          |

## Consequences

- No `<style>` elements or `style=""` attributes anywhere.
- A meta CSP cannot set `frame-ancestors` or reporting; accepted in [seo-analytics.md](../seo-analytics.md).
- Any new origin needs a change to `buildCsp` and its test.

## Revisit when

The site moves to a host that can send headers.
