# Custom domain

The site is served at https://innovacode.io (`site.url` in [src/config/site.ts](../src/config/site.ts), `site` in [astro.config.mjs](../astro.config.mjs)). GitHub Pages redirects the default `*.github.io` host and `www.innovacode.io` to it.

## GitHub settings

- Repository Settings › Pages: Source **GitHub Actions**, Custom domain `innovacode.io`, **Enforce HTTPS** on once the certificate is issued (it can take up to 24 hours after DNS resolves).
- No `CNAME` file in the repo: deploys made with GitHub Actions ignore it, and the domain is kept in the Pages settings.
- Organization Settings › Pages › Verified domains: verify `innovacode.io` with the `TXT` record GitHub shows. This stops other GitHub accounts from claiming the domain or its subdomains.

## DNS records (registrar)

| Type    | Host                                    | Value                                                                                                                     |
| ------- | --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `A`     | `@`                                     | `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153` (one record each)                              |
| `AAAA`  | `@`                                     | `2606:50c0:8000::153`, `2606:50c0:8001::153`, `2606:50c0:8002::153`, `2606:50c0:8003::153`                                |
| `CNAME` | `www`                                   | `innovacode-io.github.io.`                                                                                                |
| `TXT`   | `_github-pages-challenge-innovacode-io` | value from Organization Settings › Pages › Add a domain                                                                   |
| `TXT`   | `@`                                     | `google-site-verification=…` for the Search Console Domain property ([seo-analytics.md](seo-analytics.md#search-console)) |

Remove any registrar parking, forwarding or default `A`/`CNAME` records on `@` and `www` first: they conflict with the records above.

## Check

```sh
dig +short innovacode.io A
dig +short www.innovacode.io CNAME
curl -sI https://innovacode.io/ | head -1
```

The first prints the four GitHub addresses, the second `innovacode-io.github.io.`, the third `HTTP/2 200`.

## Services that know the domain

- Formspree: restrict the form to `innovacode.io` ([contact-form.md](contact-form.md#formspree-settings)).
- Google Analytics: the GA4 web stream URL is `https://innovacode.io`.
- Search Console: Domain property `innovacode.io` ([seo-analytics.md](seo-analytics.md#search-console)).
