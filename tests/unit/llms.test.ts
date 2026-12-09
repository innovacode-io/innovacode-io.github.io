import { describe, expect, it } from 'vitest';
import { llmsTxt } from '../../src/lib/llms';

const input = {
  name: 'Acme',
  url: 'https://acme.io',
  description: 'Senior engineering.',
  contactEmail: 'hi@acme.io',
  services: [{ title: 'AI', body: 'Agents in production.' }],
  engagements: [{ span: '2 weeks', title: 'Discovery', body: 'Map the problem.' }],
  principles: [{ title: 'No handoff', body: 'Builders scope.' }],
};

describe('llmsTxt', () => {
  const body = llmsTxt(input);

  it('starts with the llms.txt heading and summary', () => {
    expect(body.startsWith('# Acme\n\n> Senior engineering.\n')).toBe(true);
  });

  it('lists services, engagements and principles from the given copy', () => {
    expect(body).toContain('- AI: Agents in production.');
    expect(body).toContain('- Discovery (2 weeks): Map the problem.');
    expect(body).toContain('- No handoff: Builders scope.');
  });

  it('says when to use the site and how to make contact', () => {
    expect(body).toContain('## When to use this site');
    expect(body).toContain('https://acme.io/#contact');
    expect(body).toContain('hi@acme.io');
  });

  it('links both locales and the sitemap with absolute URLs', () => {
    expect(body).toContain('(https://acme.io/)');
    expect(body).toContain('(https://acme.io/pt-br/)');
    expect(body).toContain('(https://acme.io/sitemap-index.xml)');
  });
});
