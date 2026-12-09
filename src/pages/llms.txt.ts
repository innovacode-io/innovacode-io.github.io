// /llms.txt: the site guide for AI agents (docs/seo-analytics.md).
import type { APIRoute } from 'astro';
import { site } from '../config/site';
import { principles } from '../content/about';
import { engagements } from '../content/engagements';
import { services } from '../content/services';
import { ui } from '../i18n/ui';
import { llmsTxt } from '../lib/llms';

export const GET: APIRoute = () =>
  new Response(
    llmsTxt({
      name: site.name,
      url: site.url,
      description: ui.en['meta.description'],
      contactEmail: site.contactEmail,
      services: services.en,
      engagements: engagements.en,
      principles: principles.en,
    }),
    { headers: { 'content-type': 'text/markdown; charset=utf-8' } },
  );
