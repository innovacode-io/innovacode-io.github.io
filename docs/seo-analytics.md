# SEO, analytics consent and CSP

Contract for head metadata, crawler files, the analytics consent banner and the Content Security Policy. Code and tests are listed in the router in [docs/README.md](README.md).

The only site URL is `https://innovacode.io` (`site.url` in [src/config/site.ts](../src/config/site.ts)). Every absolute URL below is built from it.

## Metadata

[src/components/Seo.astro](../src/components/Seo.astro), rendered by [BaseLayout](../src/layouts/BaseLayout.astro):

- `<title>`, description, canonical (`site.url` + page path, e.g. `/` or `/pt-br/`). Title, description and image alt come from the page locale ([docs/i18n.md](i18n.md)).
- hreflang: `<link rel="alternate">` for `en` (`/`), `pt-BR` (`/pt-br/`) and `x-default` (`/`) on every indexable page, from `alternates()` in [src/i18n/ui.ts](../src/i18n/ui.ts).
- Open Graph: `og:type` website, `og:site_name`, `og:locale` (`en_US` or `pt_BR`) with `og:locale:alternate` for the other one, `og:title`, `og:description`, `og:url`, `og:image` (`https://innovacode.io/og.png`, 1200x630, with alt).
- Twitter: `summary_large_image` with title, description, image and alt.
- `theme-color` `#07090b`, `author` and `application-name` (`InnovaCode`).
- Indexable pages: `<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1">`, so Google may show the large OG image and full snippets.
- `apple-touch-icon` (`/apple-touch-icon.png`, set in BaseLayout).
- JSON-LD `@graph`, built by `buildStructuredData` in [src/lib/structured-data.ts](../src/lib/structured-data.ts): `Organization` (name, url, description, slogan, `logo` `icon-512.png` 512x512, `email` and a sales `ContactPoint` from `site.contactEmail`, `address` country `BR`, `areaServed` Worldwide, `knowsLanguage`, `knowsAbout`, `sameAs` the GitHub org, `hasOfferCatalog` pointing at the services), `WebSite` (`inLanguage` `["en", "pt-BR"]`) and, on indexable pages, `WebPage` (URL, `inLanguage`, `dateModified` = build time, `primaryImageOfPage` og.png) plus one `Service` per item of `src/content/services.ts` in the page locale. Error pages get only `Organization` and `WebSite`. It is a `<script type="application/ld+json">`, which never executes, so the CSP needs no hash for it. Facts only: no ratings, prices, people or addresses beyond the country (AGENTS.md, no invented claims).
- Error pages pass `noindex` to `BaseLayout`: `<meta name="robots" content="noindex">`, no canonical and no hreflang alternates. The 404 page still gets the CSP, the consent banner and the footer with "Privacy choices", so consent can be revoked on every page where GA can run.

## Static files

| File                                                                        | Notes                                                                                                                                                                                                                                                                                                                                                                                                                  |
| --------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [public/robots.txt](../public/robots.txt)                                   | Allow all, disallow the Search Console verification file, `Sitemap: https://innovacode.io/sitemap-index.xml`.                                                                                                                                                                                                                                                                                                          |
| `sitemap-index.xml`, `sitemap-0.xml`                                        | Built by `@astrojs/sitemap` in [astro.config.mjs](../astro.config.mjs) from `site`: `/` and `/pt-br/`, each with `xhtml:link` hreflang alternates (`i18n` option). The 404 page is left out automatically.                                                                                                                                                                                                             |
| [public/manifest.webmanifest](../public/manifest.webmanifest)               | Name, `start_url` `/`, `display` browser, colours `#07090b`, `favicon.svg` (`sizes` any), `icon-512.png` and `apple-touch-icon.png` icons.                                                                                                                                                                                                                                                                             |
| [public/favicon.svg](../public/favicon.svg)                                 | Brackets mark from the logo with the teal cursor; `favicon.ico` stays as the fallback.                                                                                                                                                                                                                                                                                                                                 |
| `public/icon-512.png`, `public/apple-touch-icon.png`                        | Generated by `npm run icons` ([scripts/generate-icons.mjs](../scripts/generate-icons.mjs)) from `favicon.svg`; commit the PNGs. The 512 one is the JSON-LD logo.                                                                                                                                                                                                                                                       |
| [public/og.png](../public/og.png)                                           | Generated, committed, under 200 KB. See below.                                                                                                                                                                                                                                                                                                                                                                         |
| `public/4638d8bcf652a97fb507d2a7c60001d0.txt`                               | IndexNow key file: its body is `INDEXNOW_KEY` from [src/lib/indexnow.ts](../src/lib/indexnow.ts). Public by design. Rotate both together.                                                                                                                                                                                                                                                                              |
| [public/google07822d7b5554a80a.html](../public/google07822d7b5554a80a.html) | Search Console verification for the old property, served byte for byte. Do not edit.                                                                                                                                                                                                                                                                                                                                   |
| `/llms.txt`                                                                 | Built by [src/pages/llms.txt.ts](../src/pages/llms.txt.ts) with `llmsTxt()` from [src/lib/llms.ts](../src/lib/llms.ts) ([llmstxt.org](https://llmstxt.org)): summary, when to use the site, services, engagement models and principles from `src/content/*`, both locale URLs and the sitemap. English only. `robots.txt` points at it in a comment. No new claims: change the copy in `src/content/*` and it follows. |
| `/.well-known/security.txt`                                                 | RFC 9116, built by [src/pages/.well-known/security.txt.ts](../src/pages/.well-known/security.txt.ts) with `securityTxt()` from [src/lib/security-txt.ts](../src/lib/security-txt.ts): contact email and form, `Expires` one year after the build (every deploy renews it). The deploy uploads it with `include-hidden-files: true`, because `upload-pages-artifact` leaves out dot folders by default.                 |

### Open Graph image

`npm run og` runs [scripts/generate-og.mjs](../scripts/generate-og.mjs): it renders `src/assets/logo.svg` on the Terminal Noir background (grid, ink logo, teal bar, mono tagline) in Playwright's Chromium and writes a 1200x630 screenshot to `public/og.png`. Needs `npx playwright install chromium` once. Rerun it after a logo or tagline change and commit the PNG; it fails if the file reaches 200 KB.

## Search Console

The verification file `google07822d7b5554a80a.html` is served on `https://innovacode.io/` too, so a URL-prefix property for `https://innovacode.io/` verifies with it. The owner can also add a Domain property for `innovacode.io` in Search Console, verifies it with the `TXT` record Google shows (added at the registrar, [domain.md](domain.md)) and submits `https://innovacode.io/sitemap-index.xml`. A new domain appears in Google only after it is crawled; request indexing for `/` and `/pt-br/` with URL Inspection to speed it up. Check the JSON-LD with the Rich Results Test after a deploy.

## Analytics consent

Nothing from Google loads until the visitor accepts.

- Storage: `localStorage` key `ic:consent`, value `granted` or `denied`. Missing, unknown or unreadable values count as `unset`. Pure helpers `readConsent` / `writeConsent` in [src/lib/consent.ts](../src/lib/consent.ts); storage errors are swallowed.
- Locales: the banner and "Privacy choices" are rendered in the page language (Portuguese copy in [src/i18n/ui.ts](../src/i18n/ui.ts)); the stored choice is shared by `/` and `/pt-br/`. The English copy follows.
- Banner: [src/components/ConsentBanner.astro](../src/components/ConsentBanner.astro), a `section` labelled "Analytics consent", `hidden` in the HTML and fixed to the bottom (no layout shift). Text: "We use Google Analytics to understand visits. Nothing loads unless you accept." Buttons "Accept analytics" and "Decline". It is not a modal: no focus trap, nothing is moved focus to on load, it sits last in the tab order. At 375x812 and 1440x900 it does not overlap the hero headline or "Start a project" (compact bar on mobile, tighter mobile hero spacing; asserted at every e2e viewport). Its button row wraps, so it reflows at 320px.
- While the banner shows, `body` gets bottom padding (the footer scrolls clear of it) and `html` gets `scroll-padding-bottom` of the bar height plus 16px (152px below 768px, 96px above), so a control focused by keyboard is scrolled above the bar, not behind it (WCAG 2.4.11).
- Script: [src/scripts/analytics.ts](../src/scripts/analytics.ts) (bundled module, no inline script). `unset` shows the banner; `granted` loads GA on every page load; `denied` loads nothing.
- Accept: stores `granted`, hides the banner, sets up `window.dataLayer` and `gtag` and appends `<script async src="https://www.googletagmanager.com/gtag/js?id=G-6PC38EYZKP">`. A failed load (ad blocker, offline) removes the tag and never throws. `js` and `config` are queued once per page: accepting again after a failed load retries the script without duplicating them.
- Consent mode: the first accept on a page queues, in order, `gtag('consent', 'default', { analytics_storage: 'denied', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' })`, `gtag('consent', 'update', { analytics_storage: 'granted' })`, then `js` and `config`. The default is queued once per page; the `granted` update is queued again only after a revoke. Ad storage is never granted.
- GA config: `gtag('config', 'G-6PC38EYZKP', { allow_google_signals: false, allow_ad_personalization_signals: false })`. The id is `site.analyticsId`. GA4 always anonymises IP addresses, so there is no `anonymize_ip` option.
- Decline: stores `denied`, hides the banner, queues `gtag('consent', 'update', { analytics_storage: 'denied' })` when gtag is set up, sets `window['ga-disable-G-6PC38EYZKP'] = true` (stops an already loaded gtag.js from sending) and expires the Google cookies matching `/^_(ga|gcl)(_|$)/` (`_ga`, `_ga_<id>`, `_gcl_*`) with `Max-Age=0; path=/`, both host-only and with `domain=<current hostname>`.
- "Privacy choices": a button in the footer of every page, the 404 page included (hidden without JS), clears the choice, stops analytics as on decline, shows the banner again and focuses "Accept analytics".
- Other tabs: a `storage` event for `ic:consent` (or a cleared storage) that leaves the choice anything but `granted` stops analytics in this tab as on decline. The banner is not reopened there.
- Without JS the banner and the footer button stay hidden and GA never loads.

## Content Security Policy

GitHub Pages cannot set response headers, so the policy is a `<meta http-equiv="Content-Security-Policy">` placed right after `<meta charset>` in [BaseLayout](../src/layouts/BaseLayout.astro), before the intro boot snippet. It is built at build time by `buildCsp({ bootSnippet })` in [src/lib/csp.ts](../src/lib/csp.ts):

```
default-src 'self'; script-src 'self' 'sha256-<THEME_BOOT_SNIPPET>' 'sha256-<INTRO_BOOT_SNIPPET>' https://www.googletagmanager.com/gtag/;
style-src 'self'; img-src 'self' data: https://*.google-analytics.com https://*.googletagmanager.com;
font-src 'self'; connect-src 'self' https://formspree.io https://*.google-analytics.com
https://*.analytics.google.com https://*.googletagmanager.com; form-action 'self' https://formspree.io;
base-uri 'self'; object-src 'none'; frame-src 'none'; manifest-src 'self'
```

- No `'unsafe-inline'`, `'unsafe-eval'` or `'unsafe-hashes'`.
- `script-src` allows Google Tag Manager only under `/gtag/`, the path of `gtag/js`. Other scripts on that host (for example `/gtm.js` containers, which can inject arbitrary tags) are blocked. Images and requests still use the wider `*.googletagmanager.com` in `img-src` and `connect-src`.
- No `upgrade-insecure-requests`: GitHub Pages serves `github.io` over HTTPS only (HSTS preloaded) and every URL on the site is relative or `https:`, so it would change nothing in production. WebKit (Safari) applies it even to `http://localhost` and `http://127.0.0.1`, which upgrades every CSS, font and script request of a local build to `https:` and fails them (e2e `webkit` project, `npm run preview` in Safari).
- The only inline executable scripts are the theme boot snippet ([docs/theme.md](theme.md)) and the intro boot snippet ([docs/intro-animation.md](intro-animation.md)). Their hashes are computed with `node:crypto` from `THEME_BOOT_SNIPPET` and `INTRO_BOOT_SNIPPET`, so an edit to either updates the policy automatically; the e2e test hashes the bytes in the served HTML.
- `style-src 'self'` also blocks `style=""` attributes and `<style>` elements. `astro.config.mjs` sets `build.inlineStylesheets: 'never'` and `vite.build.assetsInlineLimit: 0`; style with classes in CSS files only. SVG presentation attributes (`fill=`) are fine. Setting `element.style` from a bundled script is allowed (CSSOM is not covered).
- Adding a third-party origin: add it to the right directive in `buildCsp` (and its constant at the top of the file), extend [tests/unit/csp.test.ts](../tests/unit/csp.test.ts), and mock it in e2e.

Meta CSP limitations (GitHub Pages has no custom headers):

- `frame-ancestors`, `report-uri` / `report-to` and `sandbox` are ignored in a meta policy, so they are not included. The site can be framed by other origins, and violations are not reported anywhere (see [Accepted risks](#accepted-risks)).
- The policy applies only to content after the meta tag, which is why it comes first in `<head>`.

## Bing Webmaster Tools and IndexNow

The site is in Bing Webmaster Tools, imported from Search Console with `sitemap-index.xml`; Bing's index
also feeds DuckDuckGo and ChatGPT search. After every deploy the `indexnow` job in
[deploy.yml](../.github/workflows/deploy.yml) runs [scripts/indexnow.mjs](../scripts/indexnow.mjs): it
reads the live sitemap index, collects every page URL (`/` and `/pt-br/` today) and posts them to
`api.indexnow.org` with the key from [src/lib/indexnow.ts](../src/lib/indexnow.ts). A failed ping is a
workflow warning, not a failure: the pages are live and the sitemap still lists them.
`node scripts/indexnow.mjs --dry-run` prints the request without sending it.

## Tests

- Unit: [tests/unit/indexnow.test.ts](../tests/unit/indexnow.test.ts) (sitemap parsing, request body, key file matches the key); [tests/unit/consent.test.ts](../tests/unit/consent.test.ts) (default, round-trip, corrupt and throwing storage); [tests/unit/csp.test.ts](../tests/unit/csp.test.ts) (boot snippet hash, `script-src` limited to self, the hash and `https://www.googletagmanager.com/gtag/`, no unsafe keywords, Formspree and Google origins, meta-ignored directives absent).
- E2E: [tests/e2e/seo.spec.ts](../tests/e2e/seo.spec.ts) (head tags, OG image, JSON-LD, 404 noindex, robots, sitemap with both locales and hreflang alternates, manifest, no link to the GitHub Pages default host in served files); hreflang, `og:locale` and JSON-LD `inLanguage` per locale in [tests/e2e/i18n.spec.ts](../tests/e2e/i18n.spec.ts); [tests/e2e/analytics.spec.ts](../tests/e2e/analytics.spec.ts) (no GA before consent, accept, decline, persistence, keyboard, "Privacy choices", blocked gtag.js removed with no page error and config queued once, consent default denied before config, revoke sets the opt-out flag, queues a denied consent update and removes `_ga` and `_gcl_au` cookies, a decline or cleared choice in another tab stops analytics, "Privacy choices" on the 404 page, no overlap with the hero headline or CTA at every viewport, keyboard focus scrolled above the bar); [tests/e2e/csp.spec.ts](../tests/e2e/csp.spec.ts) (CSP position, every inline script hashed, no `<style>` or `style=`, zero violations and console errors across intro, consent and contact form, on `/` and `/pt-br/`).
- Google is never called: specs that can load GA import `test` from [tests/e2e/analytics-mock.ts](../tests/e2e/analytics-mock.ts), whose automatic `analyticsGuard` fixture aborts and fails on any unmocked googletagmanager.com / google-analytics.com request (it also includes the Formspree guard). `mockAnalytics(page)` fulfils them with an empty script.

## Post-deploy check

Tests never load the real gtag.js, so check production by hand after a deploy that touches analytics or the CSP:

1. Open https://innovacode.io in a private window with the browser console open, accept analytics and browse the page.
2. The console shows zero CSP violations (`Refused to load …` / `Refused to connect …`).
3. The visit shows up in GA4 › Reports › Realtime within a minute or two.

GA4 admin changes (Google Signals, Ads links, enhanced measurement features) can make gtag.js call new Google origins. After such a change, repeat the check and add any blocked origin to `buildCsp` as described above.

Do not link the GA4 property to Google Ads. It would need new origins in the CSP and new consent copy (the banner only covers analytics, and ad storage stays denied), so both must be updated first.

## Accepted risks

- Framing: a meta CSP cannot set `frame-ancestors` or `report-to`, and GitHub Pages cannot send headers (`Content-Security-Policy`, `X-Frame-Options`), so other sites can frame this one and CSP violations are not reported. Accepted: the site is static and has no login or authenticated actions to hijack.
- `npm audit`: 4 moderate advisories, dev-only, through `@lhci/cli` → `chrome-launcher` → `rimraf` → `glob` ([GHSA-c6wh-w8c3-cv3g](https://github.com/advisories/GHSA-c6wh-w8c3-cv3g)). The vulnerable code is not reachable from how Lighthouse CI is run here, and none of it ships in `dist/`. Revisit on the next `@lhci/cli` upgrade.
- GitHub Actions are pinned to first-party major tags (`actions/checkout@v7` and similar), not commit SHAs. Accepted for first-party `actions/*` only; pin any third-party action to a full SHA.
