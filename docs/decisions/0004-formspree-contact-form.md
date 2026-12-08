# 0004. Send the contact form through Formspree with progressive enhancement

- Status: accepted
- Date: 2026-12-07
- Deciders: owner

## Context

A static site cannot receive form posts. The owner wanted a form, not only an email link, at no cost.

## Decision

A native `POST` form to Formspree that works without JavaScript; `src/scripts/contact-form.ts` adds validation, a `fetch` submit with a timeout, a honeypot (`_gotcha`) and in-place success and error states. The form id comes only from the `PUBLIC_FORMSPREE_FORM_ID` Actions variable; without it the page shows the mailto fallback. Submissions go to hello@innovacode.io, which the registrar forwards. On desktop the name, email and company fields share one row in 5:4:3 columns. Contract: [contact-form.md](../contact-form.md).

## Alternatives considered

| Option                | Why not                                                                              |
| --------------------- | ------------------------------------------------------------------------------------ |
| mailto link only      | More friction for the visitor and no spam control.                                   |
| A serverless function | A second provider and code to maintain.                                              |
| Another form service  | Formspree has a free plan, AJAX support and a dashboard; no strong reason to switch. |

## Consequences

- About 50 submissions a month on the free plan.
- E2E tests must never call formspree.io; a fixture enforces it.
- formspree.io is in `connect-src` and `form-action` of the CSP.

## Revisit when

Submissions near the plan limit, or Formspree changes its free plan.
