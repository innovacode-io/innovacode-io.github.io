import { describe, expect, it } from 'vitest';
import { bookCall, nav, sections } from '../../src/config/site';
import { principles } from '../../src/content/about';
import { engagements, processSteps } from '../../src/content/engagements';
import { services } from '../../src/content/services';
import { locales, ui } from '../../src/i18n/ui';

describe('services copy', () => {
  it('has exactly four services in every locale', () => {
    for (const locale of locales) expect(services[locale]).toHaveLength(4);
  });

  it('keeps the same slugs and file labels, in the same order, in every locale', () => {
    for (const locale of locales) {
      expect(services[locale].map(({ slug, file }) => [slug, file])).toEqual(
        services.en.map(({ slug, file }) => [slug, file]),
      );
    }
  });

  it('has unique slugs and file labels', () => {
    expect(new Set(services.en.map((service) => service.slug)).size).toBe(services.en.length);
    expect(new Set(services.en.map((service) => service.file)).size).toBe(services.en.length);
  });

  it('labels each service with a .ts file name', () => {
    for (const service of services.en) expect(service.file).toMatch(/^[a-z-]+\.ts$/);
  });

  it('has a non-empty title and body for each service in every locale', () => {
    for (const locale of locales) {
      for (const service of services[locale]) {
        expect(service.title.trim()).not.toBe('');
        expect(service.body.trim()).not.toBe('');
      }
    }
  });

  it('translates every service body', () => {
    services['pt-br'].forEach((service, index) => {
      expect(service.body).not.toBe(services.en[index].body);
    });
  });

  it('lists the services in page order', () => {
    expect(services.en.map((service) => service.title)).toEqual([
      'AI engineering & LLM integration',
      'Forward deployed engineering',
      'Delivery acceleration',
      'Technical advisory',
    ]);
  });
});

describe('engagement models copy', () => {
  it('has three engagement models with span, title and body', () => {
    expect(engagements.en.map(({ span, title }) => [span, title])).toEqual([
      ['2 weeks', 'Discovery sprint'],
      ['from 3 months', 'Embedded delivery'],
      ['monthly', 'Advisory'],
    ]);
  });

  it('has the same number of models and no empty copy in every locale', () => {
    for (const locale of locales) {
      expect(engagements[locale]).toHaveLength(engagements.en.length);
      for (const { span, title, body } of engagements[locale]) {
        for (const value of [span, title, body]) expect(value.trim()).not.toBe('');
      }
    }
  });

  it('has the understand → prototype → ship → hand over process', () => {
    expect(processSteps.en).toEqual(['understand', 'prototype', 'ship', 'hand over']);
  });

  it('has four translated process steps in every locale', () => {
    for (const locale of locales) {
      expect(processSteps[locale]).toHaveLength(processSteps.en.length);
      for (const step of processSteps[locale]) expect(step.trim()).not.toBe('');
    }
  });
});

describe('sections and navigation', () => {
  it('declares the sections in page order', () => {
    expect(sections).toEqual(['services', 'work', 'about', 'contact']);
  });

  it('every nav href points at a declared section', () => {
    const ids: readonly string[] = sections;
    for (const item of [...nav, bookCall]) {
      expect(item.href).toMatch(/^#/);
      expect(ids).toContain(item.href.slice(1));
    }
  });

  it('every nav label exists and is non-empty in every locale', () => {
    for (const locale of locales) {
      for (const item of [...nav, bookCall]) expect(ui[locale][item.label].trim()).not.toBe('');
    }
  });

  it('labels the nav Services, How we work, About', () => {
    expect(nav.map((item) => ui.en[item.label])).toEqual(['Services', 'How we work', 'About']);
  });

  it('labels the Portuguese nav Serviços, Como trabalhamos, Sobre', () => {
    expect(nav.map((item) => ui['pt-br'][item.label])).toEqual([
      'Serviços',
      'Como atuamos',
      'Sobre',
    ]);
  });

  it('points Book a call at the contact section', () => {
    expect(bookCall.href).toBe('#contact');
    expect(ui.en[bookCall.label]).toBe('Book a call');
  });
});

describe('about principles', () => {
  it('has three principles with a title and body in every locale', () => {
    for (const locale of locales) {
      expect(principles[locale]).toHaveLength(3);
      for (const { title, body } of principles[locale]) {
        expect(title.trim()).not.toBe('');
        expect(body.trim()).not.toBe('');
      }
    }
  });

  it('states the direct line to the engineers and the absence of a sales handoff', () => {
    expect(principles.en.map(({ title }) => title)).toEqual([
      'No account managers',
      'No handoff from sales to delivery',
      'Built to hand over',
    ]);
  });

  it('translates every principle', () => {
    principles['pt-br'].forEach(({ title, body }, index) => {
      expect(title).not.toBe(principles.en[index].title);
      expect(body).not.toBe(principles.en[index].body);
    });
  });
});

describe('positioning', () => {
  const copy = (locale: (typeof locales)[number]) =>
    JSON.stringify([ui[locale], services[locale], engagements[locale], principles[locale]]);

  it('names the country, never the city or state', () => {
    for (const locale of locales) expect(copy(locale)).not.toMatch(/Recife|Pernambuco/);
    expect(ui.en['footer.location']).toBe('Brazil · Working worldwide');
    expect(ui['pt-br']['footer.location']).toBe('Brasil · Atuação global');
  });

  it('speaks to small and mid-sized companies without calling InnovaCode small', () => {
    expect(ui.en['hero.body']).toMatch(/small and mid-sized companies/);
    expect(ui['pt-br']['hero.body']).toMatch(/pequeno e médio porte/);
    for (const locale of locales) {
      expect(ui[locale]['about.title']).not.toMatch(/small|pequen/i);
    }
  });
});
