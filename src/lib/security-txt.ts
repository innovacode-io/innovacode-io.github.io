/**
 * security.txt body (RFC 9116, docs/seo-analytics.md). Contact is the public email and the contact
 * section. Expires is a year after the build, so every deploy renews it.
 */
const YEAR_MS = 365 * 24 * 60 * 60 * 1000;

export function securityTxt(builtAt: Date, siteUrl: string, email: string): string {
  const expires = new Date(builtAt.getTime() + YEAR_MS);
  expires.setUTCMilliseconds(0);
  return [
    `Contact: mailto:${email}`,
    `Contact: ${siteUrl}/#contact`,
    `Expires: ${expires.toISOString().replace('.000Z', 'Z')}`,
    'Preferred-Languages: en, pt',
    `Canonical: ${siteUrl}/.well-known/security.txt`,
    '',
  ].join('\n');
}
