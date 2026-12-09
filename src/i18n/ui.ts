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
  'meta.title': 'InnovaCode | AI engineering and software delivery',
  'meta.description':
    'Senior engineering consultancy that helps small and mid-sized companies put AI into production and ship software faster.',
  'meta.imageAlt': 'InnovaCode logo on a dark grid: AI engineering, forward deployed, delivery.',

  'lang.short': 'EN',
  'lang.switchTo': 'EN, Read in English',
  'theme.toLight': 'Switch to light theme',
  'theme.toDark': 'Switch to dark theme',

  'header.skip': 'Skip to content',
  'header.navLabel': 'Main',
  'nav.services': 'Services',
  'nav.work': 'How we work',
  'nav.about': 'About',
  'nav.bookCall': 'Book a call',

  'intro.status': 'ready · AI engineering · forward deployed · delivery',

  'hero.title': 'AI in production, without the enterprise overhead.',
  'hero.body':
    'A senior engineering consultancy for small and mid-sized companies. We join your team to ship AI features, speed up delivery and leave the system easier to run.',
  'hero.start': 'Start a project',
  'hero.seeServices': 'See services',

  'services.label': '// services',
  'services.title': 'Four ways we turn engineering effort into results your business can measure.',

  'work.label': '// how we work',
  'work.title': 'Start small, prove it, then scale what works.',
  'work.process': 'Process',

  'about.label': '// about',
  'about.title': 'The people you meet are the people who build.',
  'about.body':
    'InnovaCode is a Brazilian engineering consultancy working remotely with companies across time zones. We built it for companies that need senior engineering without the layers of a large consultancy: the engineers on the first call design the solution, write the code and stay accountable for it in production.',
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

  'footer.location': 'Brazil · Working worldwide',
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
  'meta.title': 'InnovaCode | Engenharia de IA e entrega de software',
  'meta.description':
    'Consultoria de engenharia sênior que ajuda empresas de pequeno e médio porte a colocar IA em produção e entregar software mais rápido.',
  'meta.imageAlt':
    'Logo da InnovaCode sobre uma grade escura: engenharia de IA, forward deployed, entrega.',

  'lang.short': 'PT',
  'lang.switchTo': 'PT, Ler em português',
  'theme.toLight': 'Mudar para o tema claro',
  'theme.toDark': 'Mudar para o tema escuro',

  'header.skip': 'Pular para o conteúdo',
  'header.navLabel': 'Principal',
  'nav.services': 'Serviços',
  'nav.work': 'Como atuamos',
  'nav.about': 'Sobre',
  'nav.bookCall': 'Agendar reunião',

  'intro.status': 'pronto · engenharia de IA · forward deployed · entrega',

  'hero.title': 'IA em produção, sem a burocracia das grandes consultorias.',
  'hero.body':
    'Consultoria de engenharia sênior para empresas de pequeno e médio porte. Entramos no seu time para colocar IA em produção, acelerar a entrega e simplificar a operação.',
  'hero.start': 'Iniciar um projeto',
  'hero.seeServices': 'Ver serviços',

  'services.label': '// serviços',
  'services.title':
    'Quatro formas de transformar esforço de engenharia em resultados que o seu negócio consegue medir.',

  'work.label': '// como atuamos',
  'work.title': 'Comece pequeno, prove o valor e depois escale o que funciona.',
  'work.process': 'Processo',

  'about.label': '// sobre',
  'about.title': 'Quem você conhece é quem constrói.',
  'about.body':
    'A InnovaCode é uma consultoria de engenharia brasileira que trabalha remotamente com empresas em diferentes fusos horários. Ela existe para empresas que precisam de engenharia sênior sem as camadas de uma grande consultoria: os engenheiros da primeira conversa desenham a solução, escrevem o código e respondem por ele em produção.',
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

  'footer.location': 'Brasil · Atuação global',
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
