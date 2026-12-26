// Languages the site is published in. The first one is the base: it lives at "/"
// and fills in any text another language has not translated yet.
//
// To add one: copy the `en` folder to e.g. `ms`, translate the values (not the keys),
// then add 'ms' below. Every page is then also built at /ms/...
export const languages = ['en'] as const;

export type Language = (typeof languages)[number];

export const defaultLanguage: Language = 'en';

/** True when the site is built for the staging editor (see docs/editor.md). */
export const editing = process.env.SITE_EDITOR === '1';
