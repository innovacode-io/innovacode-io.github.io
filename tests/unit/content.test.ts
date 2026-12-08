import { describe, expect, it } from 'vitest';
import { bookCall, nav, sections } from '../../src/config/site';
import { engagements, processSteps } from '../../src/content/engagements';
import { services } from '../../src/content/services';

describe('services copy', () => {
  it('has exactly four services', () => {
    expect(services).toHaveLength(4);
  });

  it('has unique slugs and file labels', () => {
    expect(new Set(services.map((service) => service.slug)).size).toBe(services.length);
    expect(new Set(services.map((service) => service.file)).size).toBe(services.length);
  });

  it('labels each service with a .ts file name', () => {
    for (const service of services) expect(service.file).toMatch(/^[a-z-]+\.ts$/);
  });

  it('has a non-empty title and body for each service', () => {
    for (const service of services) {
      expect(service.title.trim()).not.toBe('');
      expect(service.body.trim()).not.toBe('');
    }
  });

  it('lists the services in page order', () => {
    expect(services.map((service) => service.title)).toEqual([
      'AI engineering & LLM integration',
      'Forward deployed engineering',
      'Delivery acceleration',
      'Technical advisory',
    ]);
  });
});

describe('engagement models copy', () => {
  it('has three engagement models with span, title and body', () => {
    expect(engagements.map(({ span, title }) => [span, title])).toEqual([
      ['2 weeks', 'Discovery sprint'],
      ['from 3 months', 'Embedded delivery'],
      ['monthly', 'Advisory'],
    ]);
    for (const engagement of engagements) expect(engagement.body.trim()).not.toBe('');
  });

  it('has the understand → prototype → ship → hand over process', () => {
    expect(processSteps).toEqual(['understand', 'prototype', 'ship', 'hand over']);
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

  it('labels the nav Services, How we work, About', () => {
    expect(nav.map((item) => item.label)).toEqual(['Services', 'How we work', 'About']);
  });

  it('points Book a call at the contact section', () => {
    expect(bookCall).toEqual({ label: 'Book a call', href: '#contact' });
  });
});
