# AGENTS.md

Guide for coding agents and contributors working in this repository.

## Project

A static [Astro](https://astro.build) site for InnovaCode, a senior engineering consultancy based in Brazil, for small and mid-sized companies (AI engineering and LLM integration, forward deployed engineering, delivery acceleration, technical advisory). It is built and deployed by GitHub Actions to GitHub Pages at https://innovacode.io. The stack is deliberately free or low-cost: no server, no paid services beyond the Formspree free plan for the contact form.

Start at the router in [docs/README.md](docs/README.md) to find the doc, code and tests for each area.

## Stack

- Astro 7 (static output, built-in i18n routing: English at `/`, Brazilian Portuguese at `/pt-br/`), TypeScript
- Tailwind CSS 4 via `@tailwindcss/vite`
- Fonts: Space Grotesk and JetBrains Mono, self-hosted via Fontsource
- Vitest (unit), Playwright + axe-core (e2e and accessibility), Lighthouse CI (performance budgets)
- ESLint + Prettier
- Node 24 (see [.nvmrc](.nvmrc)), npm
- GitHub Actions ([ci.yml](.github/workflows/ci.yml), [deploy.yml](.github/workflows/deploy.yml)) and GitHub Pages
- Formspree (contact form endpoint)
- Google Analytics 4, loaded only after consent; `@astrojs/sitemap` for the sitemap

## Commands

| Command                | What it does                                                                                                                                                                                                                   |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `npm run dev`          | Start the Astro dev server with hot reload.                                                                                                                                                                                    |
| `npm run build`        | Build the static site into `dist/`.                                                                                                                                                                                            |
| `npm run preview`      | Serve `dist/` with `astro preview` for manual checks (needs a TTY; not used by e2e).                                                                                                                                           |
| `npm run og`           | Regenerate `public/og.png` (1200x630 Open Graph image) with `scripts/generate-og.mjs`; commit the PNG.                                                                                                                         |
| `npm run icons`        | Regenerate `public/icon-512.png` and `public/apple-touch-icon.png` from `public/favicon.svg` with `scripts/generate-icons.mjs`; commit the PNGs.                                                                               |
| `npm run lint`         | Run ESLint on the whole repo.                                                                                                                                                                                                  |
| `npm run format`       | Rewrite files with Prettier.                                                                                                                                                                                                   |
| `npm run format:check` | Check formatting with Prettier without writing.                                                                                                                                                                                |
| `npm run agents:sync`  | Regenerate the per-tool instruction files (`CLAUDE.md`, `.gemini/settings.json`, …) from `AGENTS.md` and `.agents/` ([docs/AGENT-SUPPORT.md](docs/AGENT-SUPPORT.md)).                                                          |
| `npm run agents:check` | Fail when a generated instruction file is missing, stale or edited by hand. Writes nothing.                                                                                                                                    |
| `npm run typecheck`    | Run `astro check` (TypeScript and Astro diagnostics).                                                                                                                                                                          |
| `npm test`             | Run Vitest unit tests in `tests/unit/`.                                                                                                                                                                                        |
| `npm run test:e2e`     | Build `dist/` (fake form id) and `dist-nofs/` (no form id), serve both with `scripts/serve-dist.mjs` and run Playwright tests in `tests/e2e/`.                                                                                 |
| `npm run lhci`         | Build `dist/` (fake form id) and run Lighthouse CI (`lighthouserc.json`) with Playwright's Chromium via `scripts/lhci.mjs`; reports in `.lighthouseci/`. Chrome runs sandboxed; `--no-sandbox` is added only when `CI` is set. |
| `npm run verify`       | Run every gate in CI order: lint, format:check, agents:check, typecheck, test, build, test:e2e, lhci.                                                                                                                          |

First run: `npm ci && npx playwright install chromium webkit`.

## Gates

CI ([ci.yml](.github/workflows/ci.yml)) runs these in order; [deploy.yml](.github/workflows/deploy.yml) calls ci.yml first, so a red gate blocks the deploy. Only `main` deploys: a manual run on another branch runs the gates and skips the build and deploy jobs.

| Gate                                        | Passes when                                                                                                                                                                                                                                                                                                                                                                                              |
| ------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| lint, format:check, agents:check, typecheck | No ESLint errors, Prettier clean, generated instruction files in sync, `astro check` clean.                                                                                                                                                                                                                                                                                                              |
| test                                        | Vitest unit tests green.                                                                                                                                                                                                                                                                                                                                                                                 |
| build                                       | `astro build` succeeds.                                                                                                                                                                                                                                                                                                                                                                                  |
| test:e2e                                    | Playwright green on `chromium-desktop` (1440x900), `mobile-chrome` (375x812), `webkit` (Desktop Safari, 1440x900) and `no-form-id`. `tests/e2e/perf.spec.ts` (Chromium only): first-load JS under 30 KB gzip, layout shift through intro and consent banner ≤ 0.02, no request off the site origin before consent.                                                                                       |
| lhci                                        | Median of 3 Lighthouse runs (default mobile emulation, simulated throttling) on `/` and `/pt-br/`: performance ≥ 0.9 (error) and ≥ 0.95 (warning), accessibility 1, best-practices ≥ 0.95, SEO 1, LCP ≤ 2000 ms, CLS ≤ 0.02, script transfer size ≤ 30 KB (`resource-summary:script:size`, gzip over lhci's compressed static server), total byte weight ≤ 250 KiB (256000 bytes; measured about 87 KB). |

A budget that cannot be met is reported with the measured value and its cause; never loosen `lighthouserc.json` silently.

## Project rules

- Tests first: write or extend the failing test, then change the code.
- `npm run verify` must be green before opening any PR. CI runs the same gates.
- No secrets in the repo. No `any`, no barrel files.
- The Formspree form id comes only from the `PUBLIC_FORMSPREE_FORM_ID` env var, set as a repository Actions variable. It is public by design (it ends up in the HTML), so it is not a secret, but it is never hard-coded.
- E2E tests must never call formspree.io. Specs import `test` from [tests/e2e/formspree.ts](tests/e2e/formspree.ts), whose automatic `formspreeGuard` fixture fails the test on any unmocked formspree.io request; mock it with `mockFormspree(page)` (`page.route`). The e2e build uses the fake id `testform123`.
- Any new third-party origin (script, style, font, image, connect, form action) requires an update to the CSP policy in [src/lib/csp.ts](src/lib/csp.ts) and its test (how-to and meta-CSP limits in [docs/seo-analytics.md](docs/seo-analytics.md)). No `<style>` elements or `style=""` attributes: `style-src 'self'` blocks them.
- Google Analytics loads only after consent ([src/scripts/analytics.ts](src/scripts/analytics.ts), key `ic:consent`). E2E tests must never call Google: specs that can load it import `test` from [tests/e2e/analytics-mock.ts](tests/e2e/analytics-mock.ts) (automatic `analyticsGuard`) and mock it with `mockAnalytics(page)`.
- No inline scripts, except the two boot snippets inlined by `BaseLayout`: `THEME_BOOT_SNIPPET` in [src/lib/theme.ts](src/lib/theme.ts) on every page ([docs/theme.md](docs/theme.md)) and `INTRO_BOOT_SNIPPET` in [src/lib/intro.ts](src/lib/intro.ts) on pages with the intro ([docs/intro-animation.md](docs/intro-animation.md)). Each stays under 600 bytes and its hash goes into the CSP automatically (`buildCsp`). The JSON-LD block is `type="application/ld+json"` and does not execute. All other scripts are Astro-processed modules.
- The site URL is https://innovacode.io (`site.url`), the custom domain served by GitHub Pages. The GitHub Pages default host redirects to it and must not be linked from source, public files, workflows or docs. Tests enforce it ([tests/unit/no-legacy.test.ts](tests/unit/no-legacy.test.ts), matcher in [tests/unit/old-origin.ts](tests/unit/old-origin.ts)).
- E2E serves the build with [scripts/serve-dist.mjs](scripts/serve-dist.mjs), not `astro preview`, which detaches into the background without a TTY and leaves orphaned servers.
- GitHub Pages source must be set to "GitHub Actions" (Settings › Pages), custom domain `innovacode.io` with "Enforce HTTPS" on. No `CNAME` file: with Actions deploys GitHub ignores it. DNS lives at the registrar ([docs/domain.md](docs/domain.md)).
- Page copy lives in typed arrays in `src/content/*` (services, engagement models, process, about principles; `Record<Locale, …>`) and in the UI dictionary `ui` in [src/i18n/ui.ts](src/i18n/ui.ts); nav items (dictionary key plus href) and the ordered section ids live in `src/config/site.ts`. Every nav and CTA anchor must target an id in `sections` ([tests/unit/content.test.ts](tests/unit/content.test.ts)); ids and anchors are the same in every locale.
- Every user-visible string exists in English and Brazilian Portuguese, with the same keys and the same content items in the same order ([tests/unit/i18n.test.ts](tests/unit/i18n.test.ts)). Add or change copy in both locales in the same change; never hard-code text in a component or script (scripts read localized text from the DOM). How-to, URLs, hreflang and what is shared across locales: [docs/i18n.md](docs/i18n.md).
- Positioning: InnovaCode serves small and mid-sized companies but never describes itself as small. Copy names the country (Brazil), never the city or state ([tests/unit/content.test.ts](tests/unit/content.test.ts)).
- No invented claims: never add clients, logos, numbers, testimonials, credentials or founder names to the copy. Copy comes from the approved mockup or from the owner.
- The header must fit phones down to 360px in both locales: Brazilian Portuguese has the longest labels ("Agendar reunião"). Before adding or widening a header item, measure the first row (wordmark, theme toggle, call button) at 360px in `/pt-br/`; [tests/e2e/theme.spec.ts](tests/e2e/theme.spec.ts) checks the 375px row in both locales.
- Buttons are pills (`.btn`, radius 999px) that lift on hover on pointer devices and press on click; the contact submit spans the form below 768px.
- Styling uses the design tokens and the `.card`, `.btn`, `.btn-primary`, `.btn-ghost`, `.label`, `.link`, `.link-inline` (underlined accent link in running text) and `.field` patterns in `src/styles/global.css`; no new colours outside the `@theme` block. The landing sections ship no JavaScript; the exceptions are the contact form enhancement in `src/scripts/contact-form.ts` (the form works without it) and the desktop-only aurora trail background in `src/scripts/aurora-trail.ts` (decorative, off on touch and with reduced motion; [docs/background-effect.md](docs/background-effect.md)).
- External links carry `rel="noopener noreferrer"`; text links inside paragraphs stay underlined (axe `link-in-text-block`).
- Docs live in `AGENTS.md` and `docs/` only. Decisions are recorded in [docs/decisions/](docs/decisions/README.md): add a record when a change alters a boundary, a dependency, an external service or a convention.
- `AGENTS.md` and `.agents/` are the one source of agent instructions for every coding tool. `CLAUDE.md`, `.agents/.generated.json` and `.gemini/settings.json` are generated: edit the source, run `npm run agents:sync` and commit both ([docs/AGENT-SUPPORT.md](docs/AGENT-SUPPORT.md)). `scripts/agents-sync.mjs` is a vendored copy, excluded from ESLint and Prettier; do not edit it.
- Docs are in English and concise. Keep the [docs/README.md](docs/README.md) router in sync when adding an area or moving files; [tests/unit/docs.test.ts](tests/unit/docs.test.ts) checks it.

<!-- agents-sync:rules-index:start -->
<!-- Generated by `node scripts/agents-sync.mjs` from .agents/rules. Edit the source. -->

## Rules

No rules in `.agents/rules/` yet.
<!-- agents-sync:rules-index:end -->
