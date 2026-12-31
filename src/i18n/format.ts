// Small text helpers, safe to import in browser scripts (they load no JSON).

let wrapValue = (_name: string, value: string | number) => String(value);
/** Lets the staging build mark the values that fill() puts in. */
export const onFill = (wrap: typeof wrapValue) => (wrapValue = wrap);

/** Fills {name} style placeholders. */
export const fill = (text: string, values: Record<string, string | number>) =>
  text.replace(/\{(\w+)\}/g, (match, key) => (key in values ? wrapValue(key, values[key]) : match));

/** Forms of a counted text. Languages can add zero, two, few and many. */
export type Plural = { other: string } & Partial<Record<Intl.LDMLPluralRule, string>>;

/** Picks the right form for a count and fills in {count}. */
export const plural = (forms: Plural, count: number, language: string) =>
  fill(forms[new Intl.PluralRules(language).select(count)] ?? forms.other, { count });

/**
 * Address of a page: '/formers#rework' → '/formers/#rework'. Without the slash Netlify answers
 * with a redirect first, which holds the old page on screen for an extra round trip.
 */
export const pageHref = (href: string, prefix = '') => {
  const [, page, hash] = href.match(/^([^#]*?)\/?(#.*)?$/)!;
  return `${prefix}${page}/${hash ?? ''}`;
};
