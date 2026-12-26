// Rules for the text in the i18n files. Used by the editor while typing and by the
// Netlify Function before saving, so nothing that breaks a page can be stored.

/** <tag>, </tag>, <br/>, <note id="..."/> and {placeholder} */
const TOKEN = /<\/?[\w-]+(?:\s[^<>]*)?\/?>|\{\w+\}/g;
// line breaks, and the invisible characters the staging markers use
const FORBIDDEN = /[\u0000-\u001f\u2060-\u206f\u{e0000}-\u{e007f}]/u;

export const MAX_TEXT = 2000;
export const MAX_ANSWER = 300;

export type Problem = 'empty' | 'long' | 'characters' | 'structure';
export type Piece = { type: 'text' | 'open' | 'close' | 'break' | 'note' | 'value'; value: string };

/** Splits a string into its text and tags, in order. */
export function pieces(text: string): Piece[] {
  const found: Piece[] = [];
  let at = 0;
  for (const match of text.matchAll(TOKEN)) {
    if (match.index > at) found.push({ type: 'text', value: text.slice(at, match.index) });
    at = match.index + match[0].length;
    const token = match[0];
    const name = token.replace(/^<\/?|[\s/>].*$/g, '');
    if (token[0] === '{') found.push({ type: 'value', value: token.slice(1, -1) });
    else if (name === 'br') found.push({ type: 'break', value: token });
    else if (name === 'note') found.push({ type: 'note', value: /id="([^"]+)"/.exec(token)?.[1] ?? '' });
    else found.push({ type: token[1] === '/' ? 'close' : 'open', value: name });
  }
  if (at < text.length) found.push({ type: 'text', value: text.slice(at) });
  return found;
}

/** Tags that only change how words look. They may be left out; links, notes and values may not. */
const STYLES = new Set(['accent', 'green', 'strong', 'dark']);

const listed = (list: Piece[], style: boolean) =>
  list
    .filter((p) => p.type !== 'text' && p.type !== 'break' && STYLES.has(p.value) === style)
    .map((p) => `${p.type}:${p.value}`)
    .sort();

/** Style tags of `before` that `after` no longer has */
export function missingStyles(before: string, after: string): string[] {
  const left = listed(pieces(after), true);
  return listed(pieces(before), true)
    .filter((tag) => {
      const at = left.indexOf(tag);
      if (at >= 0) left.splice(at, 1);
      return at < 0 && tag.startsWith('open:');
    })
    .map((tag) => tag.slice(5));
}

/** Checks new wording against the wording it replaces. Line breaks and highlights may be removed, never added. */
export function checkText(before: string, after: unknown): Problem | null {
  if (typeof after !== 'string' || !after.trim()) return 'empty';
  if (after.length > MAX_TEXT) return 'long';
  if (FORBIDDEN.test(after)) return 'characters';

  const list = pieces(after);
  if (list.some((p) => p.type === 'text' && /[<>{}]/.test(p.value))) return 'characters';

  const old = pieces(before);
  const breaks = (l: Piece[]) => l.filter((p) => p.type === 'break').length;
  if (listed(list, false).join() !== listed(old, false).join() || breaks(list) > breaks(old)) return 'structure';
  if (missingStyles(after, before).length) return 'structure';
  // only tags exactly as the site writes them, properly nested and with words inside
  if (list.some((p) => p.type === 'break' && p.value !== '<br/>')) return 'structure';
  const written = new Set(before.match(TOKEN) ?? []);
  if ((after.match(TOKEN) ?? []).some((token) => token !== '<br/>' && !written.has(token))) return 'structure';
  const open: { name: string; words: boolean }[] = [];
  for (const p of list) {
    if (p.type === 'open') open.push({ name: p.value, words: false });
    else if (p.type === 'close') {
      const last = open.pop();
      if (!last || last.name !== p.value || !last.words) return 'structure';
      if (open.length) open[open.length - 1].words = true;
    } else if (open.length && (p.type === 'value' || (p.type === 'text' && p.value.trim()))) open[open.length - 1].words = true;
  }
  return open.length ? 'structure' : null;
}

/** Checks an answer typed into a gap. It is plain text. */
export function checkAnswer(answer: unknown): Problem | null {
  if (typeof answer !== 'string' || !answer.trim()) return 'empty';
  if (answer.length > MAX_ANSWER) return 'long';
  return FORBIDDEN.test(answer) || /[<>{}]/.test(answer) ? 'characters' : null;
}
