/// <reference types="astro/client" />

interface ImportMetaEnv {
  /** Formspree form id for the contact form. Public by design; see docs/contact-form.md. */
  readonly PUBLIC_FORMSPREE_FORM_ID?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
