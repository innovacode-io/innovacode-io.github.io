# 0001. Rebuild the site as a static Astro site on GitHub Pages

- Status: accepted
- Date: 2026-12-07
- Deciders: owner

## Context

The 2021 site was a one-page Jekyll card with a dead contact email and a `CNAME` pointing at a domain that no longer resolved, so the live site was broken. InnovaCode needed a modern landing page that sells its services, on a stack that costs nothing to host, with tests the owner can trust.

## Decision

Replace Jekyll with Astro (static output, TypeScript strict) and Tailwind CSS 4, built and deployed by GitHub Actions to GitHub Pages. Every Jekyll file, the unregistered `sw.js` and the `CNAME` file were removed.

## Alternatives considered

| Option            | Why not                                                                                   |
| ----------------- | ----------------------------------------------------------------------------------------- |
| Keep Jekyll       | Ruby toolchain, weak TypeScript and test story, no component model.                       |
| Next.js on Vercel | A server and a second provider for a page that has no dynamic content.                    |
| Hugo or Eleventy  | Workable, but Astro gives typed components, built-in i18n and zero JavaScript by default. |

## Consequences

- Hosting stays free; the only paid-tier risk is the Formspree free plan.
- The site has no server: anything dynamic must be a third-party service behind the CSP.
- Pages cannot set HTTP headers, which shapes the CSP decision ([0006](0006-meta-csp-no-inline-code.md)).

## Revisit when

Server-side features are needed (auth, a blog with a CMS, API routes), or GitHub Pages limits block a feature.
