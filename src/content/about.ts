import type { Locale } from '../i18n/ui';

/**
 * About principles: how working with InnovaCode differs from a large consultancy. Copy approved by
 * the owner. Every locale has the same principles in the same order.
 */
export interface Principle {
  title: string;
  body: string;
}

export const principles: Record<Locale, readonly Principle[]> = {
  en: [
    {
      title: 'No account managers',
      body: 'You talk to the engineers doing the work, from the first call to production.',
    },
    {
      title: 'No handoff from sales to delivery',
      body: 'The people who scope the project are the people who build it, so nothing is lost between the proposal and the code.',
    },
    {
      title: 'Built to hand over',
      body: 'Tests, documentation and pairing are part of the work, so your team owns the result when we step back.',
    },
  ],
  'pt-br': [
    {
      title: 'Sem gerente de contas',
      body: 'Você fala com os engenheiros que fazem o trabalho, da primeira conversa até a produção.',
    },
    {
      title: 'Sem repasse entre vendas e entrega',
      body: 'Quem define o escopo do projeto é quem constrói, então nada se perde entre a proposta e o código.',
    },
    {
      title: 'Feito para ser repassado',
      body: 'Testes, documentação e pareamento fazem parte do trabalho, para que o seu time seja dono do resultado quando a gente sair.',
    },
  ],
};
