import type { Locale } from '../i18n/ui';

/**
 * Services copy, verbatim from the approved mockup (English) and its Brazilian Portuguese
 * translation. Do not add clients, numbers or credentials. `slug` and `file` are shared by every
 * locale; only title and body are translated.
 */
export interface Service {
  slug: string;
  /** Mono file label shown above the title. */
  file: string;
  title: string;
  body: string;
}

export const services: Record<Locale, readonly Service[]> = {
  en: [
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
  ],
  'pt-br': [
    {
      slug: 'ai-engineering',
      file: 'ai-engineering.ts',
      title: 'Engenharia de IA e integração de LLMs',
      body: 'Retrieval, agentes e avaliação integrados ao seu produto, com os guardrails, o controle de custos e os testes que mantêm tudo funcionando depois do lançamento.',
    },
    {
      slug: 'forward-deployed',
      file: 'forward-deployed.ts',
      title: 'Forward deployed engineering',
      body: 'Trabalhamos lado a lado com seus clientes ou com o time de operações, encontramos o fluxo de trabalho que vale a pena automatizar e o colocamos em produção no ambiente real deles.',
    },
    {
      slug: 'delivery',
      file: 'delivery.ts',
      title: 'Aceleração de entrega',
      body: 'CI/CD, pipelines de release, ferramentas para desenvolvedores e hábitos de time que transformam um roadmap lento em releases semanais.',
    },
    {
      slug: 'advisory',
      file: 'advisory.ts',
      title: 'Assessoria técnica',
      body: 'Revisões de arquitetura, avaliações de prontidão para IA e apoio em contratações para lideranças que querem uma segunda opinião sênior.',
    },
  ],
};
