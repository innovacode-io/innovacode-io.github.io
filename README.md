# InnovaCode website

The website of InnovaCode, a senior engineering consultancy based in Brazil, for small and mid-sized companies: AI engineering and LLM integration, forward deployed engineering, delivery acceleration and technical advisory.

It is a static [Astro](https://astro.build) site, served by GitHub Pages at https://innovacode.io in English (`/`) and Brazilian Portuguese (`/pt-br/`); see [docs/i18n.md](docs/i18n.md).

## Requirements

- Node 24 (version pinned in [.nvmrc](.nvmrc); run `nvm use`)
- npm

## Setup

```sh
npm ci
npx playwright install chromium webkit
```

## Commands

| Command            | What it does                                                                 |
| ------------------ | ---------------------------------------------------------------------------- |
| `npm run dev`      | Dev server with hot reload.                                                  |
| `npm run build`    | Build the static site into `dist/`.                                          |
| `npm test`         | Unit tests (Vitest).                                                         |
| `npm run test:e2e` | Build and run end-to-end tests (Playwright).                                 |
| `npm run verify`   | Every gate: lint, format check, typecheck, tests, build, e2e, Lighthouse CI. |

The full list is in [AGENTS.md](AGENTS.md#commands).

## Deploy

Pushing to `main` runs [.github/workflows/deploy.yml](.github/workflows/deploy.yml): the CI gates, then the build, then deployment to GitHub Pages. Pull requests run [.github/workflows/ci.yml](.github/workflows/ci.yml).

One-time setup for the repository owner:

- Settings › Pages › Source: **GitHub Actions**.
- Settings › Pages › Custom domain: `innovacode.io`, then "Enforce HTTPS" once the certificate is issued. DNS records: [docs/domain.md](docs/domain.md).
- Settings › Environments › `github-pages` › Deployment branches and tags: allow only `main`.
- Create the Formspree form and set its id as the `PUBLIC_FORMSPREE_FORM_ID` Actions variable: see [Form id and fallback](docs/contact-form.md#form-id-and-fallback) and [Formspree settings](docs/contact-form.md#formspree-settings).
- In Google Search Console, add a Domain property for `innovacode.io` and submit the sitemap: see [Search Console](docs/seo-analytics.md#search-console).
- `contactEmail` in [src/config/site.ts](src/config/site.ts) (`hello@innovacode.io`) shows next to the GitHub link in the contact fallback and error messages and goes into the JSON-LD. Leave it empty to hide it.

## Environment

| Variable                   | Where                                    | Purpose                                                                           |
| -------------------------- | ---------------------------------------- | --------------------------------------------------------------------------------- |
| `PUBLIC_FORMSPREE_FORM_ID` | Repository Actions variable (not secret) | Formspree form id for the contact form. Unset: a fallback contact block is shown. |

See [docs/contact-form.md](docs/contact-form.md).

## Contributing

Read [AGENTS.md](AGENTS.md) for rules and gates, and [docs/README.md](docs/README.md) to find the doc, code and tests for each area. The reasons behind the main choices are in [docs/decisions/](docs/decisions/README.md). Run `npm run verify` before opening a pull request.
