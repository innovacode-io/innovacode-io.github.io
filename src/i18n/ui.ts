/**
 * Locales, UI strings and path helpers (docs/i18n.md). English is the default at `/`; Brazilian
 * Portuguese lives under `/pt-br/`. Every key exists in every locale (the type enforces it and
 * tests/unit/i18n.test.ts checks it). Copy is a faithful translation of the approved English copy:
 * no new claims, clients, numbers or names.
 */
export const locales = ['en', 'pt-br'] as const;

export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = 'en';

/** BCP 47 tag for `<html lang>`, `hreflang` and `lang` attributes. */
export const langTag: Record<Locale, string> = { en: 'en', 'pt-br': 'pt-BR' };

/** Open Graph `og:locale` values. */
export const ogLocale: Record<Locale, string> = { en: 'en_US', 'pt-br': 'pt_BR' };

const en = {
  'meta.title': 'InnovaCode | AI engineering and delivery',
  'meta.description':
    'Software consultancy for AI engineering, forward deployed engineering and delivery.',
  'meta.imageAlt': 'InnovaCode logo on a dark grid: AI engineering, forward deployed, delivery.',

  'lang.short': 'EN',
  'lang.switchTo': 'EN, Read in English',

  'header.skip': 'Skip to content',
  'header.navLabel': 'Main',
  'nav.services': 'Services',
  'nav.work': 'How we work',
  'nav.about': 'About',
  'nav.bookCall': 'Book a call',

  'intro.status': 'ready · AI engineering · forward deployed · delivery',

  'hero.title': 'Senior engineers who take AI from prototype to production.',
  'hero.body':
    'InnovaCode is a software consultancy from Recife, Brazil. We embed with your team to design, build and deploy AI features, ship faster, and leave the system easier to run.',
  'hero.start': 'Start a project',
  'hero.seeServices': 'See services',

  'services.label': '// services',
  'services.title': 'Four ways we help teams ship software that works.',

  'work.label': '// how we work',
  'work.title': 'Start small, prove it, then scale what works.',
  'work.process': 'Process',

  'about.label': '// about',
  'about.title': 'A small senior studio. You talk to the people who build.',
  'about.body':
    'InnovaCode started in Recife, Brazil, and works remotely with teams across time zones. No account managers and no handoffs between sales and delivery: the engineers you meet are the engineers who write the code.',
  'about.openSource': 'We publish our open source work at',

  'contact.label': '// contact',
  'contact.title': 'Tell us what you are building.',
  'contact.fallback': 'Find us on GitHub at',
  'contact.orEmail': 'or email',
  'contact.field.name': 'name',
  'contact.field.email': 'email',
  'contact.field.company': 'company (optional)',
  'contact.field.message': 'what are you working on?',
  'contact.field.honeypot': 'Leave this field empty',
  'contact.notice': 'Your message is sent through Formspree and used only to reply to you.',
  'contact.send': 'Send message',
  'contact.sending': 'Sending…',
  'contact.error.name-required': 'Please enter your name.',
  'contact.error.email-required': 'Please enter your email.',
  'contact.error.email-invalid': 'Please enter a valid email address.',
  'contact.error.message-too-short': 'Please write at least 20 characters.',
  'contact.failure.server':
    'Sorry, the message could not be sent. Please try again, or reach us on GitHub at',
  'contact.failure.unknown':
    'We could not confirm your message was sent. It may have arrived; if you send it again we might receive it twice. You can also reach us on GitHub at',
  'contact.success.mark': '✓ sent.',
  'contact.success.body': 'Thanks. We will reply by email.',

  'footer.location': 'Recife, Brazil',
  'footer.privacy': 'Privacy choices',

  'consent.label': 'Analytics consent',
  'consent.text': 'We use Google Analytics to understand visits. Nothing loads unless you accept.',
  'consent.accept': 'Accept analytics',
  'consent.decline': 'Decline',

  'notFound.title': 'Page not found',
  'notFound.description': 'This page does not exist.',
  'notFound.body': 'The page you are looking for does not exist.',
  'notFound.home': 'Back to home',
} as const;

export type UiKey = keyof typeof en;

export type UiStrings = Record<UiKey, string>;

const ptBr: UiStrings = {
  'meta.title': 'InnovaCode | Engenharia de IA e entrega',
  'meta.description':
    'Consultoria de software em engenharia de IA, forward deployed engineering e entrega.',
  'meta.imageAlt':
    'Logo da InnovaCode sobre uma grade escura: engenharia de IA, forward deployed, entrega.',

  'lang.short': 'PT',
  'lang.switchTo': 'PT, Ler em português',

  'header.skip': 'Pular para o conteúdo',
  'header.navLabel': 'Principal',
  'nav.services': 'Serviços',
  'nav.work': 'Como atuamos',
  'nav.about': 'Sobre',
  'nav.bookCall': 'Agendar reunião',

  'intro.status': 'pronto · engenharia de IA · forward deployed · entrega',

  'hero.title': 'Engenheiros seniores que levam IA do protótipo à produção.',
  'hero.body':
    'A InnovaCode é uma consultoria de software de Recife, Brasil. Atuamos no seu time para projetar, construir e implantar IA, entregar mais rápido e deixar o sistema mais fácil de operar.',
  'hero.start': 'Iniciar um projeto',
  'hero.seeServices': 'Ver serviços',

  'services.label': '// serviços',
  'services.title': 'Quatro formas de ajudar times a entregar software que funciona.',

  'work.label': '// como atuamos',
  'work.title': 'Comece pequeno, prove o valor e depois escale o que funciona.',
  'work.process': 'Processo',

  'about.label': '// sobre',
  'about.title': 'Um estúdio pequeno e sênior. Você fala com quem constrói.',
  'about.body':
    'A InnovaCode nasceu em Recife, no Brasil, e trabalha remotamente com times em diferentes fusos horários. Sem gerentes de conta e sem repasses entre vendas e entrega: os engenheiros que você conhece são os mesmos que escrevem o código.',
  'about.openSource': 'Publicamos nosso trabalho open source em',

  'contact.label': '// contato',
  'contact.title': 'Conte o que você está construindo.',
  'contact.fallback': 'Fale com a gente no GitHub em',
  'contact.orEmail': 'ou pelo e-mail',
  'contact.field.name': 'nome',
  'contact.field.email': 'e-mail',
  'contact.field.company': 'empresa (opcional)',
  'contact.field.message': 'no que você está trabalhando?',
  'contact.field.honeypot': 'Deixe este campo vazio',
  'contact.notice': 'Sua mensagem é enviada pelo Formspree e usada apenas para responder a você.',
  'contact.send': 'Enviar mensagem',
  'contact.sending': 'Enviando…',
  'contact.error.name-required': 'Informe seu nome.',
  'contact.error.email-required': 'Informe seu e-mail.',
  'contact.error.email-invalid': 'Informe um endereço de e-mail válido.',
  'contact.error.message-too-short': 'Escreva pelo menos 20 caracteres.',
  'contact.failure.server':
    'Desculpe, não foi possível enviar a mensagem. Tente novamente ou fale com a gente no GitHub em',
  'contact.failure.unknown':
    'Não conseguimos confirmar o envio da sua mensagem. Ela pode ter chegado; se você enviar de novo, talvez a gente receba duas vezes. Você também pode falar com a gente no GitHub em',
  'contact.success.mark': '✓ enviada.',
  'contact.success.body': 'Obrigado. Vamos responder por e-mail.',

  'footer.location': 'Recife, Brasil',
  'footer.privacy': 'Preferências de privacidade',

  'consent.label': 'Consentimento de analytics',
  'consent.text': 'Usamos o Google Analytics para entender visitas. Nada carrega sem seu aceite.',
  'consent.accept': 'Aceitar analytics',
  'consent.decline': 'Recusar',

  'notFound.title': 'Página não encontrada',
  'notFound.description': 'Esta página não existe.',
  'notFound.body': 'A página que você procura não existe.',
  'notFound.home': 'Voltar ao início',
};

export const ui: Record<Locale, UiStrings> = { en, 'pt-br': ptBr };

function isLocale(value: string): value is Locale {
  return (locales as readonly string[]).includes(value);
}

/** Locale of a URL path: its first segment when that is a non-default locale, else the default. */
export function getLocale(pathname: string): Locale {
  const segment = pathname.split('/')[1] ?? '';
  return isLocale(segment) ? segment : defaultLocale;
}

/** The path without its locale prefix, always starting with `/`. */
function stripLocale(pathname: string): string {
  const locale = getLocale(pathname);
  if (locale === defaultLocale) return pathname || '/';
  return pathname.slice(locale.length + 1) || '/';
}

/** The same page in `locale`: `/` stays unprefixed for the default, `/pt-br/` for Portuguese. */
export function localizePath(pathname: string, locale: Locale): string {
  const path = stripLocale(pathname);
  return locale === defaultLocale ? path : `/${locale}${path}`;
}

/** The locale the language switcher points to. */
export function otherLocale(locale: Locale): Locale {
  return locales.find((candidate) => candidate !== locale) ?? defaultLocale;
}

export interface Alternate {
  hreflang: string;
  href: string;
}

/** `<link rel="alternate">` targets for a page: one per locale plus x-default (the default). */
export function alternates(pathname: string, origin: string): Alternate[] {
  const href = (locale: Locale) => new URL(localizePath(pathname, locale), origin).href;
  return [
    ...locales.map((locale) => ({ hreflang: langTag[locale], href: href(locale) })),
    { hreflang: 'x-default', href: href(defaultLocale) },
  ];
}
