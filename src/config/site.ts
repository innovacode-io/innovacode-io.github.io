import { parseFormId } from '../lib/contact';

export const site = {
  name: 'InnovaCode',
  url: 'https://innovacode-io.github.io',
  tagline: 'Software consultancy for AI engineering, forward deployed engineering and delivery.',
  location: 'Recife, Brazil',
  github: 'https://github.com/innovacode-io',
  /** Google Analytics 4 measurement id, loaded only after consent (docs/seo-analytics.md). */
  analyticsId: 'G-6PC38EYZKP',
  contactEmail: '' as string,
  /**
   * Formspree form id from PUBLIC_FORMSPREE_FORM_ID at build time (docs/contact-form.md).
   * Null when unset or malformed: the contact section then shows the fallback block.
   */
  formspreeFormId: parseFormId(import.meta.env.PUBLIC_FORMSPREE_FORM_ID),
} as const;

/** Home page section ids after the hero, in page order (AGENTS.md). Every nav and CTA anchor targets one. */
export const sections = ['services', 'work', 'about', 'contact'] as const;

export type SectionId = (typeof sections)[number];

export interface NavItem {
  label: string;
  href: `#${SectionId}`;
}

/** Header navigation links, in order. */
export const nav: readonly NavItem[] = [
  { label: 'Services', href: '#services' },
  { label: 'How we work', href: '#work' },
  { label: 'About', href: '#about' },
];

/** Primary header call to action. */
export const bookCall: NavItem = { label: 'Book a call', href: '#contact' };
