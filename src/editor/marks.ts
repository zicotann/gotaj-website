// Invisible markers that tell the staging editor which i18n key a piece of text came from.
// OPEN key SEP text CLOSE. The key is written in Unicode "tag" characters, which mirror
// ASCII but never show. Only used when the site is built with SITE_EDITOR=1.
const OPEN = '\u2061';
const SEP = '\u2062';
const CLOSE = '\u2063';
const TAG = 0xe0000;

export const mark = (key: string, value: string | number) =>
  OPEN + [...key].map((c) => String.fromCodePoint(TAG + c.codePointAt(0)!)).join('') + SEP + value + CLOSE;

/** Text, or a marked part. Keys that start with "=" are {placeholder} values. */
export type Part = string | { key: string; parts: Part[] };
export type Token = { type: 'text'; text: string } | { type: 'open'; key: string } | { type: 'close' };

export const hasMarks = (text: string) => text.includes(OPEN) || text.includes(CLOSE);

export function tokens(text: string): Token[] {
  const found: Token[] = [];
  for (const [piece] of text.matchAll(/\u2061[^\u2062]*\u2062|\u2063|[^\u2061\u2063]+/g)) {
    if (piece[0] === OPEN) {
      const key = [...piece.slice(1, -1)].map((c) => String.fromCodePoint(c.codePointAt(0)! - TAG)).join('');
      found.push({ type: 'open', key });
    } else if (piece === CLOSE) found.push({ type: 'close' });
    else found.push({ type: 'text', text: piece });
  }
  return found;
}

export function parse(text: string): Part[] {
  const root: Part[] = [];
  const stack = [root];
  for (const token of tokens(text)) {
    const here = stack[stack.length - 1];
    if (token.type === 'text') here.push(token.text);
    else if (token.type === 'open') {
      const parts: Part[] = [];
      here.push({ key: token.key, parts });
      stack.push(parts);
    } else if (stack.length > 1) stack.pop();
  }
  return root;
}

export const plain = (parts: Part[]): string => parts.map((p) => (typeof p === 'string' ? p : plain(p.parts))).join('');
