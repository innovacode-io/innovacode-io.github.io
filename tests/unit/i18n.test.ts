import { describe, expect, it } from 'vitest';
import {
  alternates,
  defaultLocale,
  getLocale,
  langTag,
  localizePath,
  locales,
  ogLocale,
  otherLocale,
  ui,
} from '../../src/i18n/ui';

const ORIGIN = 'https://innovacode-io.github.io';

describe('locales', () => {
  it('has English as the default and Brazilian Portuguese as the second locale', () => {
    expect(locales).toEqual(['en', 'pt-br']);
    expect(defaultLocale).toBe('en');
  });

  it('maps each locale to its html lang / hreflang tag and Open Graph locale', () => {
    expect(langTag).toEqual({ en: 'en', 'pt-br': 'pt-BR' });
    expect(ogLocale).toEqual({ en: 'en_US', 'pt-br': 'pt_BR' });
  });

  it('pairs each locale with the other one for the language switcher', () => {
    expect(otherLocale('en')).toBe('pt-br');
    expect(otherLocale('pt-br')).toBe('en');
  });
});

describe('ui dictionary', () => {
  const keys = (locale: (typeof locales)[number]) => Object.keys(ui[locale]).sort();

  it('has the same keys in every locale', () => {
    for (const locale of locales) expect(keys(locale)).toEqual(keys(defaultLocale));
  });

  it('has no empty strings', () => {
    for (const locale of locales) {
      const empty = Object.entries(ui[locale]).filter(([, value]) => value.trim() === '');
      expect(empty, locale).toEqual([]);
    }
  });

  it('translates the page copy (only brand and technical terms are shared)', () => {
    const shared = Object.keys(ui.en).filter(
      (key) => ui.en[key as keyof typeof ui.en] === ui['pt-br'][key as keyof typeof ui.en],
    );
    expect(shared).toEqual([]);
  });

  it('names the switcher target in its own language', () => {
    expect(ui['pt-br']['lang.short']).toBe('PT');
    expect(ui['pt-br']['lang.switchTo']).toBe('PT, Ler em português');
    expect(ui.en['lang.short']).toBe('EN');
    expect(ui.en['lang.switchTo']).toBe('EN, Read in English');
  });
});

describe('getLocale', () => {
  it.each([
    ['/', 'en'],
    ['', 'en'],
    ['/404', 'en'],
    ['/pt-br', 'pt-br'],
    ['/pt-br/', 'pt-br'],
    ['/pt-br/anything', 'pt-br'],
    ['/pt-brx/', 'en'],
    ['/PT-BR/', 'en'],
  ])('%j → %s', (path, expected) => {
    expect(getLocale(path)).toBe(expected);
  });
});

describe('localizePath', () => {
  it.each([
    ['/', 'en', '/'],
    ['/', 'pt-br', '/pt-br/'],
    ['/pt-br/', 'en', '/'],
    ['/pt-br/', 'pt-br', '/pt-br/'],
    ['/pt-br', 'en', '/'],
    ['/about', 'pt-br', '/pt-br/about'],
    ['/pt-br/about', 'en', '/about'],
  ] as const)('%j in %s → %j', (path, locale, expected) => {
    expect(localizePath(path, locale)).toBe(expected);
  });
});

describe('alternates', () => {
  it.each(['/', '/pt-br/'])('lists en, pt-BR and x-default for %s', (path) => {
    expect(alternates(path, ORIGIN)).toEqual([
      { hreflang: 'en', href: `${ORIGIN}/` },
      { hreflang: 'pt-BR', href: `${ORIGIN}/pt-br/` },
      { hreflang: 'x-default', href: `${ORIGIN}/` },
    ]);
  });
});
