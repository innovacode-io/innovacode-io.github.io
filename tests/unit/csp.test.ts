import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { buildCsp, scriptHash } from '../../src/lib/csp';
import { INTRO_BOOT_SNIPPET } from '../../src/lib/intro';
import { THEME_BOOT_SNIPPET } from '../../src/lib/theme';

function directives(policy: string): Map<string, string[]> {
  return new Map(
    policy
      .split(';')
      .map((part) => part.trim().split(/\s+/))
      .filter((tokens) => tokens[0])
      .map(([name, ...values]) => [name, values]),
  );
}

describe('content security policy', () => {
  const policy = buildCsp({ bootSnippets: [THEME_BOOT_SNIPPET, INTRO_BOOT_SNIPPET] });
  const parsed = directives(policy);
  const hash = (source: string) =>
    `'sha256-${createHash('sha256').update(source, 'utf8').digest('base64')}'`;
  const bootHash = hash(INTRO_BOOT_SNIPPET);
  const themeHash = hash(THEME_BOOT_SNIPPET);

  it('hashes a script as a CSP source expression', () => {
    expect(scriptHash(INTRO_BOOT_SNIPPET)).toBe(bootHash);
  });

  it('allows only self, the two boot snippet hashes and the gtag.js path in script-src', () => {
    expect(parsed.get('script-src')).toEqual([
      "'self'",
      themeHash,
      bootHash,
      'https://www.googletagmanager.com/gtag/',
    ]);
  });

  it('never allows unsafe-inline or unsafe-eval', () => {
    expect(policy).not.toMatch(/unsafe-inline|unsafe-eval|unsafe-hashes/);
  });

  it('allows Formspree in form-action and connect-src', () => {
    expect(parsed.get('form-action')).toEqual(["'self'", 'https://formspree.io']);
    expect(parsed.get('connect-src')).toContain('https://formspree.io');
  });

  it('allows Google Analytics where gtag.js needs it', () => {
    expect(parsed.get('connect-src')).toEqual(
      expect.arrayContaining([
        'https://*.google-analytics.com',
        'https://*.analytics.google.com',
        'https://*.googletagmanager.com',
      ]),
    );
    expect(parsed.get('img-src')).toEqual(
      expect.arrayContaining(['https://*.google-analytics.com', 'https://*.googletagmanager.com']),
    );
  });

  it('locks down the remaining directives', () => {
    expect(parsed.get('default-src')).toEqual(["'self'"]);
    expect(parsed.get('style-src')).toEqual(["'self'"]);
    expect(parsed.get('font-src')).toEqual(["'self'"]);
    expect(parsed.get('base-uri')).toEqual(["'self'"]);
    expect(parsed.get('object-src')).toEqual(["'none'"]);
    expect(parsed.get('frame-src')).toEqual(["'none'"]);
    expect(parsed.get('manifest-src')).toEqual(["'self'"]);
  });

  it('leaves out upgrade-insecure-requests (WebKit upgrades http://localhost, breaking local builds)', () => {
    expect(parsed.has('upgrade-insecure-requests')).toBe(false);
  });

  it('leaves out directives a meta CSP ignores', () => {
    expect(parsed.has('frame-ancestors')).toBe(false);
    expect(parsed.has('report-to')).toBe(false);
    expect(parsed.has('report-uri')).toBe(false);
    expect(parsed.has('sandbox')).toBe(false);
  });

  it('changes when the snippet changes', () => {
    expect(buildCsp({ bootSnippets: [THEME_BOOT_SNIPPET, `${INTRO_BOOT_SNIPPET};`] })).not.toBe(
      policy,
    );
  });
});
