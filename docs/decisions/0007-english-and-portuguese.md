# 0007. Serve English at / and Brazilian Portuguese at /pt-br/

- Status: accepted
- Date: 2026-12-08
- Deciders: owner

## Context

The site started in English to reach clients abroad. The owner asked for Brazilian Portuguese too, with English as the default.

## Decision

Astro's built-in i18n routing (`defaultLocale: 'en'`, `prefixDefaultLocale: false`). All copy lives in typed `Record<Locale, …>` content and the `ui` dictionary; tests require the same keys and items in both locales. No automatic redirect by browser language. Contract: [i18n.md](../i18n.md).

## Alternatives considered

| Option                           | Why not                                                                             |
| -------------------------------- | ----------------------------------------------------------------------------------- |
| Redirect by Accept-Language      | Not possible on a static host without JavaScript, and hides a locale from crawlers. |
| A translation service at runtime | Third-party JavaScript and lower quality.                                           |

## Consequences

- Every copy change touches both locales in the same change.
- `hreflang` alternates and two sitemap entries per page.

## Revisit when

A third language, or pages that exist in only one locale.
