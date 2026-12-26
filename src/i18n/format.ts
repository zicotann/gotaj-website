// Small text helpers, safe to import in browser scripts (they load no JSON).

/** Fills {name} style placeholders. */
export const fill = (text: string, values: Record<string, string | number>) =>
  text.replace(/\{(\w+)\}/g, (match, key) => (key in values ? String(values[key]) : match));

/** Forms of a counted text. Languages can add zero, two, few and many. */
export type Plural = { other: string } & Partial<Record<Intl.LDMLPluralRule, string>>;

/** Picks the right form for a count and fills in {count}. */
export const plural = (forms: Plural, count: number, language: string) =>
  fill(forms[new Intl.PluralRules(language).select(count)] ?? forms.other, { count });
