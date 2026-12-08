/** The site's canonical origin: the custom domain served by GitHub Pages. */
export const SITE_ORIGIN = 'https://innovacode.io';

/**
 * Matches a URL on the GitHub Pages default host, which now redirects to the custom domain. No
 * page, crawler file or doc may link to it. The bare host stays allowed (it is the `www` CNAME
 * target in docs/domain.md), and so does `github.com/innovacode-io`.
 */
export const OLD_ORIGIN = /(?:https?:)?\/\/innovacode-io\.github\.io/i;
