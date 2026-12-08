/** Services copy, verbatim from the approved mockup. Do not add clients, numbers or credentials. */
export interface Service {
  slug: string;
  /** Mono file label shown above the title. */
  file: string;
  title: string;
  body: string;
}

export const services: readonly Service[] = [
  {
    slug: 'ai-engineering',
    file: 'ai-engineering.ts',
    title: 'AI engineering & LLM integration',
    body: 'Retrieval, agents and evaluation built into your product, with the guardrails, cost controls and tests that keep them working after launch.',
  },
  {
    slug: 'forward-deployed',
    file: 'forward-deployed.ts',
    title: 'Forward deployed engineering',
    body: 'We sit with your customers or operations team, find the workflow worth automating, and ship it into their real environment.',
  },
  {
    slug: 'delivery',
    file: 'delivery.ts',
    title: 'Delivery acceleration',
    body: 'CI/CD, release pipelines, developer tooling and team habits that turn a slow roadmap into weekly releases.',
  },
  {
    slug: 'advisory',
    file: 'advisory.ts',
    title: 'Technical advisory',
    body: 'Architecture reviews, AI readiness assessments and hiring support for leaders who want a second senior opinion.',
  },
];
