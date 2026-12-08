import { site } from '../config/site';
import { services } from '../content/services';
import { langTag, locales, ui, type Locale } from '../i18n/ui';

/**
 * Schema.org JSON-LD graph for a page (docs/seo-analytics.md): the organisation (logo, contact,
 * country, languages, topics and service catalog), the website, the page and one Service node per
 * service in the page locale. Facts only: nothing here that is not already on the page or in
 * src/config/site.ts. Every URL is absolute on site.url.
 */
export interface StructuredDataInput {
  locale: Locale;
  title: string;
  description: string;
  /** Page path with its locale prefix, e.g. `/` or `/pt-br/`. */
  path: string;
  /** ISO 8601 build time, used as the page's dateModified. */
  dateModified: string;
  /** Error pages: only the organisation and website, no page or services. */
  noindex?: boolean;
}

const AREA_SERVED = 'Worldwide';
const LANGUAGE_NAMES = ['English', 'Portuguese'];
const TOPICS = [
  'Artificial intelligence',
  'Large language models',
  'Retrieval-augmented generation',
  'AI agents',
  'Software delivery',
  'Continuous integration and delivery',
  'Software architecture',
];

export function buildStructuredData(input: StructuredDataInput): Record<string, unknown> {
  const { locale, title, description, path, dateModified, noindex = false } = input;
  const t = ui[locale];
  const home = new URL('/', site.url).href;
  const url = new URL(path, site.url).href;
  const organizationId = `${home}#organization`;
  const serviceNodes = services[locale].map((service) => ({
    '@type': 'Service',
    '@id': `${url}#service-${service.slug}`,
    name: service.title,
    description: service.body,
    serviceType: service.title,
    provider: { '@id': organizationId },
    areaServed: AREA_SERVED,
  }));
  const email = site.contactEmail || undefined;

  const organization = {
    '@type': 'Organization',
    '@id': organizationId,
    name: site.name,
    url: home,
    description: t['meta.description'],
    slogan: t['hero.title'],
    email,
    logo: {
      '@type': 'ImageObject',
      url: new URL('/icon-512.png', site.url).href,
      width: 512,
      height: 512,
    },
    image: new URL('/og.png', site.url).href,
    address: { '@type': 'PostalAddress', addressCountry: 'BR' },
    areaServed: AREA_SERVED,
    knowsLanguage: locales.map((each) => langTag[each]),
    knowsAbout: [...services.en.map((service) => service.title), ...TOPICS],
    ...(email && {
      contactPoint: [
        {
          '@type': 'ContactPoint',
          contactType: 'sales',
          email,
          availableLanguage: LANGUAGE_NAMES,
          areaServed: AREA_SERVED,
        },
      ],
    }),
    sameAs: [site.github],
    ...(!noindex && {
      hasOfferCatalog: {
        '@type': 'OfferCatalog',
        name: t['services.title'],
        itemListElement: serviceNodes.map((node) => ({
          '@type': 'Offer',
          itemOffered: { '@id': node['@id'] },
        })),
      },
    }),
  };

  const website = {
    '@type': 'WebSite',
    '@id': `${home}#website`,
    name: site.name,
    url: home,
    description: t['meta.description'],
    inLanguage: locales.map((each) => langTag[each]),
    publisher: { '@id': organizationId },
  };

  const page = {
    '@type': 'WebPage',
    '@id': `${url}#webpage`,
    name: title,
    description,
    url,
    inLanguage: langTag[locale],
    dateModified,
    isPartOf: { '@id': website['@id'] },
    about: { '@id': organizationId },
    primaryImageOfPage: {
      '@type': 'ImageObject',
      url: new URL('/og.png', site.url).href,
      width: 1200,
      height: 630,
    },
  };

  return {
    '@context': 'https://schema.org',
    '@graph': noindex ? [organization, website] : [organization, website, page, ...serviceNodes],
  };
}
