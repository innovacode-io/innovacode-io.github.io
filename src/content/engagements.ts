import type { Locale } from '../i18n/ui';

/**
 * Engagement models and process copy, verbatim from the approved mockup (English) and its
 * Brazilian Portuguese translation. Every locale has the same models in the same order.
 */
export interface Engagement {
  /** Mono duration label shown above the title. */
  span: string;
  title: string;
  body: string;
}

export const engagements: Record<Locale, readonly Engagement[]> = {
  en: [
    {
      span: '2 weeks',
      title: 'Discovery sprint',
      body: 'Map the problem, prototype the riskiest part, and leave a plan with costs and trade-offs.',
    },
    {
      span: 'from 3 months',
      title: 'Embedded delivery',
      body: 'Engineers inside your team, shipping to production from the first weeks.',
    },
    {
      span: 'monthly',
      title: 'Advisory',
      body: 'A few hours a month of senior review, decisions and unblocking.',
    },
  ],
  'pt-br': [
    {
      span: '2 semanas',
      title: 'Sprint de discovery',
      body: 'Mapear o problema, prototipar a parte mais arriscada e deixar um plano com custos e trade-offs.',
    },
    {
      span: 'a partir de 3 meses',
      title: 'Entrega embarcada',
      body: 'Engenheiros dentro do seu time, colocando em produção desde as primeiras semanas.',
    },
    {
      span: 'mensal',
      title: 'Assessoria',
      body: 'Algumas horas por mês de revisão sênior, decisões e desbloqueios.',
    },
  ],
};

/** Process strip under the engagement models. */
export const processSteps: Record<Locale, readonly string[]> = {
  en: ['understand', 'prototype', 'ship', 'hand over'],
  'pt-br': ['entender', 'prototipar', 'entregar', 'repassar'],
};
