/** Engagement models and process copy, verbatim from the approved mockup. */
export interface Engagement {
  /** Mono duration label shown above the title. */
  span: string;
  title: string;
  body: string;
}

export const engagements: readonly Engagement[] = [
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
];

/** Process strip under the engagement models. */
export const processSteps = ['understand', 'prototype', 'ship', 'hand over'] as const;
