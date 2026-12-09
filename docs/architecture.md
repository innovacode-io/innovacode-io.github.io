<!-- docs-synced-at: ff42322 -->

# Architecture

**When to read:** before adding a module, changing how pages are built, or touching anything that runs in the browser or talks to an outside service.

## What this project is

The marketing site of InnovaCode: one landing page in English (`/`) and Brazilian Portuguese (`/pt-br/`), plus a 404 page. It is a static [Astro](https://astro.build) build deployed to GitHub Pages at https://innovacode.io. There is no server: the only runtime dependencies are Formspree (contact form) and Google Analytics 4 (after consent). Why each piece is the way it is: [decisions/](decisions/README.md).

## Modules

| Module                           | Responsibility                                                                                               | Doc                                                                                                                        |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------- |
| `src/pages/`                     | One file per URL. Both home pages render `Home.astro` with their `locale`.                                   | [i18n.md](i18n.md)                                                                                                         |
| `src/layouts/BaseLayout.astro`   | `<html>`, the meta CSP, fonts, SEO head, the theme and intro boot snippets (the only inline scripts).        | [seo-analytics.md](seo-analytics.md), [intro-animation.md](intro-animation.md)                                             |
| `src/components/`                | Astro components. Sections render HTML only; they ship no JavaScript of their own.                           | [README.md](README.md) (router)                                                                                            |
| `src/content/`, `src/i18n/ui.ts` | All copy: typed `Record<Locale, …>` arrays and the `ui` dictionary.                                          | [i18n.md](i18n.md)                                                                                                         |
| `src/config/site.ts`             | Site URL, nav, section ids, contact email, analytics id, Formspree id (from the env var).                    | [domain.md](domain.md), [contact-form.md](contact-form.md)                                                                 |
| `src/lib/`                       | Pure TypeScript, unit tested: validation, consent, CSP, structured data, intro and trail maths.              | One doc per area in the router                                                                                             |
| `src/scripts/`                   | The browser modules: intro controller, contact form enhancement, analytics loader, aurora trail.             | [intro-animation.md](intro-animation.md), [contact-form.md](contact-form.md), [background-effect.md](background-effect.md) |
| `src/styles/`                    | Tailwind 4 entry with the `@theme` tokens and the shared patterns (`.btn`, `.card`, `.field`, …); intro CSS. | [development-standards.md](development-standards.md)                                                                       |
| `public/`                        | Files served as they are: favicon, icons, OG image, robots, manifest, Search Console verification file.      | [seo-analytics.md](seo-analytics.md)                                                                                       |
| `scripts/`                       | Node scripts: local static server, Lighthouse runner, OG and icon generators, agents sync (vendored).        | [testing.md](testing.md), [AGENT-SUPPORT.md](AGENT-SUPPORT.md)                                                             |

## Boundaries

- Logic that can be tested without a browser lives in `src/lib/` and has no DOM access. `src/scripts/` wires it to the page.
- Scripts read localized text from the DOM (`data-*` attributes rendered by the components); they never hold copy.
- Every external origin is listed in `buildCsp` in `src/lib/csp.ts`. Adding one means changing the policy and its test.
- Only `main` deploys. Every deploy runs the full CI gates first.

## Data flow

1. Build: Astro renders both locales to static HTML in `dist/`, hashes the intro boot snippet into the CSP and writes the sitemap.
2. Page load: the boot snippet decides whether the intro plays (`sessionStorage` key `ic:intro`, reload, reduced motion). Fonts and assets come from the same origin.
3. Consent: the banner stores `granted` or `denied` in `localStorage` (`ic:consent`). Only `granted` loads `gtag.js` from Google.
4. Contact: without JavaScript the form posts to Formspree natively. With JavaScript, `contact-form.ts` validates, posts with `fetch` and shows the result in place. Formspree forwards to hello@innovacode.io.

## External services

| Service                  | Used for                                     | Configured in                                                    | Failure behaviour                                              |
| ------------------------ | -------------------------------------------- | ---------------------------------------------------------------- | -------------------------------------------------------------- |
| GitHub Pages and Actions | Hosting, HTTPS, CI and deploy                | `.github/workflows/`, repository Settings › Pages                | A red gate blocks the deploy; the live site stays as it was.   |
| Registrar DNS            | `innovacode.io` records and email forwarding | Registrar panel ([domain.md](domain.md))                         | —                                                              |
| Formspree (free plan)    | Contact form submissions                     | Actions variable `PUBLIC_FORMSPREE_FORM_ID`; Formspree dashboard | Error state keeps the values; the mailto link stays available. |
| Google Analytics 4       | Visit statistics, after consent only         | `site.analyticsId`                                               | A blocked or failed load is ignored.                           |
| Google Search Console    | Indexing and rich results                    | Verification file in `public/`                                   | —                                                              |

## Build and runtime

- Build: `npm run build` (Astro, static output) into `dist/`.
- Node 24 (`.nvmrc`), npm.
- No server-side rendering, no service worker.

## Known constraints

- GitHub Pages sets no custom headers, so the CSP is a `<meta>` tag: no `frame-ancestors`, no reporting ([seo-analytics.md](seo-analytics.md)).
- The Formspree free plan accepts about 50 submissions a month.
- GitHub Pages serves one `404.html` for every locale.

## Related documentation

- [development-standards.md](development-standards.md)
- [testing.md](testing.md)
- [decisions/](decisions/README.md)
