import { createHash } from 'node:crypto';

/**
 * Content Security Policy, delivered as a <meta http-equiv> by BaseLayout (docs/seo-analytics.md).
 * Build-time only (node:crypto). Any new third-party origin goes into DIRECTIVES below.
 * A meta CSP ignores frame-ancestors, report-uri/report-to and sandbox, so they are left out.
 * No upgrade-insecure-requests: the site is HTTPS-only (github.io is HSTS-preloaded) and every URL
 * is relative or https, so it adds nothing there, while WebKit applies it to http://localhost and
 * 127.0.0.1 and breaks every CSS, font and script load of a local build (e2e, Lighthouse, preview).
 */
/** Path-limited: only gtag.js (`/gtag/js`) may run, not other Tag Manager containers (`/gtm.js`). */
const GTAG_SCRIPTS = 'https://www.googletagmanager.com/gtag/';
const GA = ['https://*.google-analytics.com', 'https://*.analytics.google.com'];
const FORMSPREE = 'https://formspree.io';

/** CSP source expression for an inline script: 'sha256-<base64 of the exact UTF-8 bytes>'. */
export function scriptHash(source: string): string {
  return `'sha256-${createHash('sha256').update(source, 'utf8').digest('base64')}'`;
}

export interface CspOptions {
  /**
   * The only inline scripts on the site, run before first paint: THEME_BOOT_SNIPPET
   * (src/lib/theme.ts, every page) and INTRO_BOOT_SNIPPET (src/lib/intro.ts, pages with the intro).
   */
  bootSnippets: readonly string[];
}

export function buildCsp({ bootSnippets }: CspOptions): string {
  const directives: [string, ...string[]][] = [
    ['default-src', "'self'"],
    ['script-src', "'self'", ...bootSnippets.map(scriptHash), GTAG_SCRIPTS],
    ['style-src', "'self'"],
    ['img-src', "'self'", 'data:', GA[0], 'https://*.googletagmanager.com'],
    ['font-src', "'self'"],
    ['connect-src', "'self'", FORMSPREE, ...GA, 'https://*.googletagmanager.com'],
    ['form-action', "'self'", FORMSPREE],
    ['base-uri', "'self'"],
    ['object-src', "'none'"],
    ['frame-src', "'none'"],
    ['manifest-src', "'self'"],
  ];
  return directives.map((tokens) => tokens.join(' ')).join('; ');
}
