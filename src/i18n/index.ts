// Text for the page being built. In a component:
//   const { text, path } = useI18n(Astro.url);
//   text.contact.form.email   path('/formers')
// Strings with tags such as <accent> are rendered with Rich.astro.
import { mark } from '../editor/marks';
import { defaultLanguage, editing, languages, type Language } from './config';
import about from './en/about.json';
import common from './en/common.json';
import contact from './en/contact.json';
import formers from './en/formers.json';
import home from './en/home.json';
import innovations from './en/innovations.json';
import results from './en/results.json';
import { onFill } from './format';

const base = { about, common, contact, formers, home, innovations, results };
export type Text = typeof base;

const files = import.meta.glob<Record<string, unknown>>('./*/*.json', { eager: true, import: 'default' });

/** Takes each value from `over`, or from the base language when it is missing. */
function merge<T>(under: T, over: unknown): T {
  if (over === undefined || over === null || over === '') return under;
  if (typeof under !== 'object' || under === null || typeof over !== 'object') return over as T;
  const result = (Array.isArray(under) ? [...under] : { ...under }) as Record<string, unknown>;
  for (const [key, value] of Object.entries(over)) result[key] = merge(result[key], value);
  return result as T;
}

/** Staging only: marks every string with its key, so the editor knows what was clicked. */
function markAll<T>(value: T, key: string): T {
  if (typeof value === 'string') return mark(key, value) as T;
  if (Array.isArray(value)) return value.map((v, i) => markAll(v, `${key}.${i}`)) as T;
  return Object.fromEntries(Object.entries(value as object).map(([k, v]) => [k, markAll(v, key ? `${key}.${k}` : k)])) as T;
}
if (editing) onFill((name, value) => mark(`=${name}`, value));

const texts = Object.fromEntries(
  languages.map((language) => [
    language,
    Object.fromEntries(
      Object.entries(base).map(([name, value]) => {
        const text = merge<unknown>(value, files[`./${language}/${name}.json`]);
        return [name, editing ? markAll(text, name) : text];
      }),
    ),
  ]),
) as Record<Language, Text>;

const isLanguage = (value: string): value is Language => (languages as readonly string[]).includes(value);

export function useI18n(url: URL) {
  const first = url.pathname.split('/')[1];
  const language = isLanguage(first) ? first : defaultLanguage;
  const prefix = language === defaultLanguage ? '' : `/${language}`;
  /** Current page without the language prefix or trailing slash, e.g. '/formers' */
  const page = url.pathname.slice(prefix.length).replace(/\/$/, '') || '/';

  return {
    language,
    page,
    text: texts[language],
    /** Link to a page in the current language: path('/formers#match') */
    path: (href: string) => (href === '/' ? prefix || '/' : `${prefix}${href}`),
  };
}

/** One entry per language for getStaticPaths. The base language has no prefix. */
export const languagePaths = () =>
  languages.map((language) => ({ params: { lang: language === defaultLanguage ? undefined : language } }));
