// /.well-known/security.txt (RFC 9116, docs/seo-analytics.md).
import type { APIRoute } from 'astro';
import { site } from '../../config/site';
import { securityTxt } from '../../lib/security-txt';

export const GET: APIRoute = () =>
  new Response(securityTxt(new Date(), site.url, site.contactEmail), {
    headers: { 'content-type': 'text/plain; charset=utf-8' },
  });
