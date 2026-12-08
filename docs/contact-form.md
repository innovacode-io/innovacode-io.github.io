# Contact form

Contract for the contact form in the `#contact` section. Code and tests are listed in the router in [docs/README.md](README.md).

## Files

- [src/lib/contact.ts](../src/lib/contact.ts): pure logic. `validateContact`, `isHoneypotTripped`, `buildEndpoint`, `parseFormId`, `submitContact`, `CONTACT_TIMEOUT_MS`.
- [src/components/ContactForm.astro](../src/components/ContactForm.astro): markup. Works as a native form without JS.
- [src/scripts/contact-form.ts](../src/scripts/contact-form.ts): progressive enhancement (validation, `fetch` submit, states). Bundled by Astro as an external module; no inline script.
- [src/components/ContactSection.astro](../src/components/ContactSection.astro): renders `ContactForm` when `site.formspreeFormId` is set, otherwise the fallback block.
- [src/components/ContactLinks.astro](../src/components/ContactLinks.astro): the fallback contact links (GitHub, plus `site.contactEmail` when set), shared by the fallback block and both error messages.
- [src/config/site.ts](../src/config/site.ts): `formspreeFormId`, read from `PUBLIC_FORMSPREE_FORM_ID` at build time.

## Fields

| Name      | Id                | Type            | Rules                                                                                                                                 |
| --------- | ----------------- | --------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `name`    | `contact-name`    | text            | Required; not empty after trimming. Native `required`.                                                                                |
| `email`   | `contact-email`   | `type="email"`  | Required; `local@domain.tld` shape, no spaces. Native `required`, `type="email"`.                                                     |
| `company` | `contact-company` | text            | Optional.                                                                                                                             |
| `message` | `contact-message` | textarea        | Required; at least 20 characters after trimming. Native `required`, `minlength="20"`.                                                 |
| `_gotcha` | `contact-gotcha`  | text (honeypot) | Visually hidden (`sr-only`) inside an `aria-hidden` wrapper labelled "Leave this field empty"; `tabindex="-1"`, `autocomplete="off"`. |

Layout: from 768px name, email and company share one row in columns `5fr 4fr 3fr` (name widest, then email), spanning the same width as the message; below 768px every field and the submit button take the full width.

Labels are mono lowercase ("name", "email", "company (optional)", "what are you working on?"). Every string on this page is the English copy; the Portuguese copy for `/pt-br/` lives under the same `contact.*` keys in [src/i18n/ui.ts](../src/i18n/ui.ts) ([docs/i18n.md](i18n.md)). Each required field has an error `<p id="<id>-error">`. Test hooks: `data-testid="contact-form"`, `contact-submit`, `contact-error`, `contact-success`.

## States

`idle → submitting → success | error`, and `error → submitting` on retry.

- `idle`: the script sets `novalidate` on the form so custom errors replace browser bubbles. On submit, `validateContact` runs first and returns an error code per invalid field (`CONTACT_ERRORS`: `name-required`, `email-required`, `email-invalid`, `message-too-short`). The message is read from the form's `data-error-<code>` attribute, rendered in the page language. Invalid fields get `aria-invalid="true"`, their error text (via `textContent`) and `aria-describedby="<id>-error"`; focus moves to the first invalid field; no request is sent.
- `submitting`: button disabled, `aria-busy="true"`, label from the button's `data-sending-label` ("Sending…"). A flag plus the disabled button make double clicks and repeat Enter presses send one request.
- `success`: the form is reset and hidden; "✓ sent. Thanks. We will reply by email." appears in the `role="status"` region, which takes focus (`tabindex="-1"`).
- `error`: the `role="alert"` region shows one of two messages, each with the GitHub link and `site.contactEmail` when set. Typed values stay; the button is re-enabled and takes focus, so a retry is one key press away.

| Reason    | Cause                                                                                      | Message                                                                                                                                                 |
| --------- | ------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `server`  | Formspree answered with a non-2xx status: the message was definitely not accepted.         | "Sorry, the message could not be sent. Please try again, or reach us on GitHub at …"                                                                    |
| `unknown` | Network failure (fetch threw) or no answer within 15s: the request may still have arrived. | "We could not confirm your message was sent. It may have arrived; if you send it again we might receive it twice. You can also reach us on GitHub at …" |

The panels are `data-contact-error="server"` and `data-contact-error="unknown"`; only the one for the current reason is shown.

Timeout: `submitContact` passes `AbortSignal.timeout(timeoutMs)` to `fetch` (default `CONTACT_TIMEOUT_MS`, 15000) and also races the signal, so even a fetch that ignores it ends as `unknown`. Where `AbortSignal.timeout` does not exist (older Safari) it uses an `AbortController` aborted by `setTimeout`, cleared once the request settles. The signal is created inside the `try`, so nothing in `submitContact` can throw past it. The script also wraps the submit in `try`/`finally`: the button always leaves the busy state, and an unexpected error shows the `unknown` message. The script reads an optional `data-timeout-ms` attribute on the form at submit time and uses it instead of the default. No markup sets it: it is a test hook, set at runtime by the e2e test for a request that never answers, so the production build and its HTML stay identical and the real 15s default is what ships.

Honeypot choice: when `_gotcha` is filled, the script sends nothing and shows the normal success state, so bots get no signal. Without JS, the field is posted and Formspree drops the submission.

User input is never written back into the DOM.

## Endpoint

- `POST https://formspree.io/f/<id>`, header `Accept: application/json`, body `FormData`.
- `buildEndpoint(id)` accepts only an id that passes the `parseFormId` pattern and throws otherwise, so a bad id fails the build instead of producing another URL.
- Before sending, the script checks `new URL(form.action).origin === 'https://formspree.io'` (`FORMSPREE_ORIGIN`). Any other action shows the `server` message and nothing is sent.
- Above the submit button: "Your message is sent through Formspree and used only to reply to you." (`data-testid="contact-notice"`). There is no privacy policy page yet; that is for the owner to write.
- Without JS: native `<form method="POST" action="https://formspree.io/f/<id>">`, so it still submits (Formspree shows its own thank-you page).

## Form id and fallback

- `<id>` comes only from the `PUBLIC_FORMSPREE_FORM_ID` env var at build time (typed in [src/env.d.ts](../src/env.d.ts); see [.env.example](../.env.example)). It is public by design (it ends up in the HTML), not a secret, and never hard-coded.
- `parseFormId` trims it and accepts only `/^[A-Za-z0-9]+$/`. Empty or malformed counts as not configured: the form is not rendered and the fallback block (`data-slot="contact-form"`, GitHub link and `site.contactEmail` when set) is shown instead.
- Local builds: copy `.env.example` to `.env` (gitignored) and set the id.
- Production: [deploy.yml](../.github/workflows/deploy.yml) passes `${{ vars.PUBLIC_FORMSPREE_FORM_ID }}` to the build step. Set it in GitHub under Settings › Secrets and variables › Actions › Variables › New repository variable, name `PUBLIC_FORMSPREE_FORM_ID`, value the id after `/f/`. Use a variable, not a secret. If unset, the site deploys with the fallback block.

## Formspree settings

- Free plan: about 50 submissions per month.
- Restrict the form to the domain `innovacode.io` (Form settings › Restrict to domain).
- Disable reCAPTCHA for the form: AJAX submissions fail with it on. The honeypot and Formspree's own spam filtering stay on.
- `formspree.io` is allowed in the CSP (`form-action` and `connect-src`) in [src/lib/csp.ts](../src/lib/csp.ts) ([docs/seo-analytics.md](seo-analytics.md)).

## Tests

- Unit ([tests/unit/contact.test.ts](../tests/unit/contact.test.ts)): validation table (error codes), a message for every code in every locale, honeypot, endpoint shape, `buildEndpoint` throwing on unparsed ids, `parseFormId`, `submitContact` status mapping, request shape and abort signal (stubbed `fetch`), and the `unknown` result for a rejected fetch and for never-settling fetches (one that honours the signal, one that ignores it) with a 20ms timeout, and the same timeout with `AbortSignal.timeout` removed.
- E2E ([tests/e2e/contact.spec.ts](../tests/e2e/contact.spec.ts)): notice above the button, valid submit, form action off formspree.io (`server` message, nothing sent), invalid input, 422/500 (`server` message), aborted request and a request that never answers with `data-timeout-ms="500"` (`unknown` message), button refocused after an error, retry, honeypot, double click plus repeated `requestSubmit()` while the first request is held (one request), no-JS native form and submit. Accessibility of the idle, error and success states is in [tests/e2e/a11y.spec.ts](../tests/e2e/a11y.spec.ts). Portuguese validation, sending, error and success copy is in [tests/e2e/i18n.spec.ts](../tests/e2e/i18n.spec.ts).
- The e2e build uses the fake id `testform123` (`PUBLIC_FORMSPREE_FORM_ID` set in the first `webServer` of [playwright.config.ts](../playwright.config.ts)).
- formspree.io is never called. Specs import `test` from [tests/e2e/formspree.ts](../tests/e2e/formspree.ts): its automatic `formspreeGuard` fixture aborts and records, at the context level, any formspree.io request that no page mock handled and fails the test if there was one. `mockFormspree(page, respond)` installs the page-level mock (`page.route`) and returns the recorded requests.
- Fallback ([tests/e2e/contact-fallback.spec.ts](../tests/e2e/contact-fallback.spec.ts)): the `no-form-id` Playwright project runs against a second build without the id (`astro build --outDir dist-nofs`, served on port 4322 by `scripts/serve-dist.mjs` with `DIST=dist-nofs`). A real build is checked rather than a rendered component, because the id is inlined at build time.
