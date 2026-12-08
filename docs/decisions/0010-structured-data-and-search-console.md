# 0010. Describe the site with one JSON-LD graph and verify Search Console by file

- Status: accepted
- Date: 2026-12-08
- Deciders: owner

## Context

After the domain move, a search for the brand showed no rich information.

## Decision

`src/lib/structured-data.ts` builds one `@graph` per page: `Organization` (logo `ImageObject`, email, `ContactPoint`, country, `knowsAbout`, offer catalog), `WebSite`, `WebPage` and one `Service` per service. Indexable pages carry full `robots` directives; PNG icons (512 px and Apple touch) exist for logos. Search Console uses a URL-prefix property for `https://innovacode.io/`, verified by the existing `google07822d7b5554a80a.html` file, with the sitemap submitted. Details: [seo-analytics.md](../seo-analytics.md).

## Alternatives considered

| Option                           | Why not                                                                                          |
| -------------------------------- | ------------------------------------------------------------------------------------------------ |
| Domain property only             | Needs a DNS `TXT` record; the URL-prefix property verified at once with a file already deployed. |
| Microdata attributes in the HTML | Harder to test and to keep in both locales than one generated graph.                             |

## Consequences

- JSON-LD shape changes need the unit and e2e tests updated.
- The verification file is served byte for byte and must not be edited.

## Revisit when

Google reports structured-data errors, or new page types are added.
