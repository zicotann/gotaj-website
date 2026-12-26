// Finds values in the i18n JSON by dotted id. No JSON is loaded here, so browser code can use it.

type Tree = { [key: string]: unknown };

/** What was filled in for a note: `true` is confirmed, a string is an answer. */
export type Answer = true | string | null;

export const find = (tree: unknown, id: string): unknown =>
  id.split('.').reduce<unknown>(
    (node, key) => (node && typeof node === 'object' && Object.hasOwn(node, key) ? (node as Tree)[key] : undefined),
    tree,
  );

/** An answer in one language, or in the base language until it is translated. */
export function answerFor(answers: Tree, id: string, language: string, base = 'en'): Answer {
  const answer = Object.hasOwn(answers, id) ? answers[id] : null;
  if (!answer) return null;
  if (typeof answer !== 'object') return true;
  const byLanguage = answer as Record<string, string>;
  return byLanguage[language] ?? byLanguage[base] ?? Object.values(byLanguage)[0] ?? null;
}
