import { describe, expect, it } from 'vitest';
import { site } from '../../src/config/site';
import { services } from '../../src/content/services';
import { ui } from '../../src/i18n/ui';
import { buildStructuredData } from '../../src/lib/structured-data';

const ORIGIN = 'https://innovacode.io';
const MODIFIED = '2026-12-08T12:00:00.000Z';

type Node = Record<string, unknown> & { '@type': string | string[]; '@id': string };

function graph(options: Partial<Parameters<typeof buildStructuredData>[0]> = {}): Node[] {
  const data = buildStructuredData({
    locale: 'en',
    title: ui.en['meta.title'],
    description: ui.en['meta.description'],
    path: '/',
    dateModified: MODIFIED,
    ...options,
  });
  expect(data['@context']).toBe('https://schema.org');
  return data['@graph'] as Node[];
}

function byType(nodes: Node[], type: string): Node[] {
  return nodes.filter((node) => [node['@type']].flat().includes(type));
}

describe('structured data', () => {
  it('describes the organisation with logo, contact, country, languages and topics', () => {
    const [organization] = byType(graph(), 'Organization');
    expect(organization).toMatchObject({
      '@id': `${ORIGIN}/#organization`,
      name: 'InnovaCode',
      url: `${ORIGIN}/`,
      email: 'hello@innovacode.io',
      description: ui.en['meta.description'],
      sameAs: ['https://github.com/innovacode-io'],
      address: { '@type': 'PostalAddress', addressCountry: 'BR' },
      areaServed: 'Worldwide',
      knowsLanguage: ['en', 'pt-BR'],
      logo: {
        '@type': 'ImageObject',
        url: `${ORIGIN}/icon-512.png`,
        width: 512,
        height: 512,
      },
      contactPoint: [
        {
          '@type': 'ContactPoint',
          contactType: 'sales',
          email: 'hello@innovacode.io',
          availableLanguage: ['English', 'Portuguese'],
        },
      ],
    });
    expect(organization.knowsAbout).toEqual(
      expect.arrayContaining(services.en.map((service) => service.title)),
    );
  });

  it('lists every service with its localized name, description and provider', () => {
    for (const locale of ['en', 'pt-br'] as const) {
      const path = locale === 'en' ? '/' : '/pt-br/';
      const nodes = graph({ locale, path });
      const items = byType(nodes, 'Service');
      expect(items.map((item) => item.name)).toEqual(services[locale].map((s) => s.title));
      expect(items.map((item) => item.description)).toEqual(services[locale].map((s) => s.body));
      for (const item of items) {
        expect(item['@id']).toMatch(new RegExp(`^${ORIGIN}${path}#service-[a-z-]+$`));
        expect(item.provider).toEqual({ '@id': `${ORIGIN}/#organization` });
        expect(item.areaServed).toBe('Worldwide');
      }
      const [organization] = byType(nodes, 'Organization');
      const catalog = organization.hasOfferCatalog as { itemListElement: unknown[] };
      expect(catalog).toMatchObject({
        '@type': 'OfferCatalog',
        name: ui[locale]['services.title'],
      });
      expect(catalog.itemListElement).toEqual(
        items.map((item) => ({ '@type': 'Offer', itemOffered: { '@id': item['@id'] } })),
      );
    }
  });

  it('describes the website in both languages and the page in its own', () => {
    const nodes = graph({ locale: 'pt-br', path: '/pt-br/' });
    const [website] = byType(nodes, 'WebSite');
    expect(website).toMatchObject({
      '@id': `${ORIGIN}/#website`,
      url: `${ORIGIN}/`,
      inLanguage: ['en', 'pt-BR'],
      publisher: { '@id': `${ORIGIN}/#organization` },
    });
    const [page] = byType(nodes, 'WebPage');
    expect(page).toMatchObject({
      '@id': `${ORIGIN}/pt-br/#webpage`,
      url: `${ORIGIN}/pt-br/`,
      name: ui.en['meta.title'],
      inLanguage: 'pt-BR',
      dateModified: MODIFIED,
      isPartOf: { '@id': `${ORIGIN}/#website` },
      about: { '@id': `${ORIGIN}/#organization` },
      primaryImageOfPage: {
        '@type': 'ImageObject',
        url: `${ORIGIN}/og.png`,
        width: 1200,
        height: 630,
      },
    });
  });

  it('keeps error pages to the organisation and website', () => {
    const nodes = graph({ noindex: true, path: '/404' });
    expect(nodes.map((node) => node['@type'])).toEqual(['Organization', 'WebSite']);
  });

  it('uses only absolute URLs on the site origin or GitHub', () => {
    const urls = JSON.stringify(graph()).match(/https?:\/\/[^"]+/g) ?? [];
    for (const url of urls) {
      expect(
        url.startsWith(`${ORIGIN}/`) || url === site.github || url === 'https://schema.org',
      ).toBe(true);
    }
  });
});
