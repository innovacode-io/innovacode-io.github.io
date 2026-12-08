# 0008. Serve the site at innovacode.io over HTTPS from GitHub Pages

- Status: accepted
- Date: 2026-12-08
- Deciders: owner

## Context

The owner registered `innovacode.io` again. The site must be reachable there over HTTPS, and the old `*.github.io` host must not compete with it.

## Decision

Custom domain `innovacode.io` in Settings › Pages with Enforce HTTPS, DNS at the registrar (apex `A`/`AAAA`, `www` `CNAME`), no `CNAME` file. GitHub redirects the `github.io` host and `www` to the apex. `site.url` is the only origin in the code; a test forbids links to the old host. hello@innovacode.io is an email forward at the registrar. Steps: [domain.md](../domain.md).

## Alternatives considered

| Option                          | Why not                        |
| ------------------------------- | ------------------------------ |
| Stay on innovacode-io.github.io | Weaker brand and email domain. |
| A CDN or proxy in front         | Cost and another provider.     |

## Consequences

- The `www` certificate is issued separately by GitHub and can lag behind the apex.
- Formspree, GA4 and Search Console must know the domain.

## Revisit when

A move away from GitHub Pages.
