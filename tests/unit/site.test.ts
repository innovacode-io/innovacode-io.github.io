import { describe, expect, it } from 'vitest';
import { site } from '../../src/config/site';
import { DEAD_DOMAIN, DEAD_HOST } from './dead-domain';

describe('site config', () => {
  it('serves from the GitHub Pages root URL', () => {
    expect(site.url).toBe('https://innovacode-io.github.io');
  });

  it('has no trailing slash', () => {
    expect(site.url.endsWith('/')).toBe(false);
  });

  it('never references the dead custom domain', () => {
    expect(JSON.stringify(site)).not.toMatch(DEAD_DOMAIN);
  });
});

describe('dead domain matcher', () => {
  it.each([
    `https://${DEAD_HOST}`,
    `contact@${DEAD_HOST}`,
    `${DEAD_HOST}/about`,
    `www.${DEAD_HOST}`,
    `//${DEAD_HOST.toUpperCase()}`,
  ])('flags %s', (value) => {
    expect(value).toMatch(DEAD_DOMAIN);
  });

  it.each(['https://innovacode-io.github.io', 'https://github.com/innovacode-io'])(
    'allows %s',
    (value) => {
      expect(value).not.toMatch(DEAD_DOMAIN);
    },
  );
});
