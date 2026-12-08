<!-- docs-synced-at: ff42322 -->

# Troubleshooting

**When to read:** when install, build, tests or the deploy fail, or the live site does not look right.

## Environment

- Node 24 (`.nvmrc`): run `nvm use`. Another major usually fails in `astro check` or Playwright.
- Install: `npm ci && npx playwright install chromium webkit`.

## Tests

### Many contact or WebKit e2e tests fail at once locally

Cause: another server listens on port 4321 and Playwright reuses it, often a build without the form id. Fix: stop it (`pkill -f serve-dist.mjs`) and rerun. Start manual servers with another `PORT`.

### `agents:check` fails

Cause: `AGENTS.md` or `.agents/` changed without running the sync, or a generated file (`CLAUDE.md`, `.gemini/settings.json`, `.agents/.generated.json`) was edited by hand. Fix: `npm run agents:sync` and commit the result.

### A Lighthouse budget fails only in CI

CI runners are slower and Lighthouse takes the median of 3 runs. Read the report artifact (`lighthouseci`) before changing code. Never loosen `lighthouserc.json` to pass.

## Deploy

### The deploy workflow fails before building

The deploy calls the CI workflow first. Open the failed job of the `verify` step; the build and deploy jobs are skipped by design.

### The deploy fails with a Formspree id error

`PUBLIC_FORMSPREE_FORM_ID` (repository Actions variable) must be the letters and digits after `/f/`. Without it the site shows the mailto fallback instead of the form.

## Live site

### `https://www.innovacode.io` has no certificate

GitHub issues the `www` certificate separately and can take up to 24 hours. If it is still missing, remove and add the custom domain again in Settings › Pages ([domain.md](domain.md)).

### Form submissions do not arrive

Check the Formspree dashboard for the submission, then the destination address. Formspree suppresses an address after a bounce; it must be removed from the suppression list in Formspree ([contact-form.md](contact-form.md)).

### The site does not appear in Google

A new domain is indexed only after a crawl. Check Search Console › Pages and request indexing for `/` and `/pt-br/` ([seo-analytics.md](seo-analytics.md#search-console)).

## Add an entry

Title the problem with the exact error or symptom, then the cause, then the fix.
