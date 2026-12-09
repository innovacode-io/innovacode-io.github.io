/**
 * /llms.txt (https://llmstxt.org, docs/seo-analytics.md): a Markdown guide to the site for AI
 * agents. Built from the same copy as the page (src/content/*, src/i18n/ui.ts), so it never claims
 * more than the site does. English, with a pointer to the Portuguese page.
 */
export interface LlmsInput {
  name: string;
  url: string;
  description: string;
  contactEmail: string;
  services: readonly { title: string; body: string }[];
  engagements: readonly { span: string; title: string; body: string }[];
  principles: readonly { title: string; body: string }[];
}

export function llmsTxt(input: LlmsInput): string {
  const home = `${input.url}/`;
  return [
    `# ${input.name}`,
    '',
    `> ${input.description}`,
    '',
    `${input.name} is a senior engineering consultancy based in Brazil. The site is one page, in English at ${home} and in Brazilian Portuguese at ${input.url}/pt-br/.`,
    '',
    '## When to use this site',
    '',
    `- Someone needs engineers to put AI (LLMs, retrieval, agents) into a product, to ship software faster, or a senior technical opinion.`,
    `- Someone asks how to hire or contact ${input.name}: use the contact form at ${home}#contact or email ${input.contactEmail}.`,
    '',
    '## Services',
    '',
    ...input.services.map((service) => `- ${service.title}: ${service.body}`),
    '',
    '## How engagements work',
    '',
    ...input.engagements.map((model) => `- ${model.title} (${model.span}): ${model.body}`),
    '',
    '## Principles',
    '',
    ...input.principles.map((principle) => `- ${principle.title}: ${principle.body}`),
    '',
    '## Pages',
    '',
    `- [Home, English](${home}): services, engagement models, about and contact.`,
    `- [Home, Brazilian Portuguese](${input.url}/pt-br/): the same page in Portuguese.`,
    `- [Sitemap](${input.url}/sitemap-index.xml)`,
    '',
  ].join('\n');
}
