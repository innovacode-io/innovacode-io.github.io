import { describe, expect, it } from 'vitest';
import { site } from '../../src/config/site';
import { OLD_ORIGIN, SITE_ORIGIN } from './old-origin';

describe('site config', () => {
  it('serves from the custom domain', () => {
    expect(site.url).toBe(SITE_ORIGIN);
    expect(site.url).toBe('https://innovacode.io');
  });

  it('has no trailing slash', () => {
    expect(site.url.endsWith('/')).toBe(false);
  });

  it('never references the GitHub Pages default host', () => {
    expect(JSON.stringify(site)).not.toMatch(OLD_ORIGIN);
  });
});

describe('old origin matcher', () => {
  it.each([
    'https://innovacode-io.github.io',
    'http://innovacode-io.github.io/pt-br/',
    '//innovacode-io.github.io/og.png',
  ])('flags %s', (value) => {
    expect(value).toMatch(OLD_ORIGIN);
  });

  it.each([
    'https://innovacode.io',
    'https://github.com/innovacode-io',
    'innovacode-io.github.io.',
  ])('allows %s', (value) => {
    expect(value).not.toMatch(OLD_ORIGIN);
  });
});
