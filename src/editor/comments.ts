// The rules for comments. No network code here, so it can be tested alone.

/** Kept on the staging branch. The site itself never reads it. */
export const COMMENTS = 'comments.json';
export const CATEGORIES = ['add', 'remove', 'change', 'other'] as const;
export type Category = (typeof CATEGORIES)[number];
export const MAX_COMMENT = 2000;

/** How to find the element again, see anchor.ts */
export interface Anchor {
  path: string;
  tag: string;
  /** What is in it: text keys, a photo or wording */
  print: string;
  /** Which one, when several have the same tag and print */
  nth: number;
}

export interface NewComment {
  page: string;
  /** "Photo", and where it is: "Sales team" */
  name: string;
  where: string;
  category: Category;
  text: string;
  anchor: Anchor;
}
export type Comment = NewComment & { id: number; done: boolean; created: string };
export type CommentFile = { next: number; comments: Comment[] };

export type Action =
  | { action: 'add'; comment: NewComment }
  | { action: 'done'; id: number; done: boolean }
  | { action: 'delete'; id: number };

const text = (value: unknown, max: number, empty = false): value is string =>
  typeof value === 'string' && value.length <= max && (empty || !!value.trim());
const whole = (value: unknown): value is number => Number.isInteger(value) && (value as number) >= 0;

/** The known fields, or null when something is wrong with them. */
function clean(c: any): NewComment | null {
  const a = c?.anchor;
  if (!a || !text(a.path, 1000) || !text(a.tag, 40) || !text(a.print, 400, true) || !whole(a.nth)) return null;
  if (!text(c.name, 120) || !text(c.where, 160, true) || !text(c.text, MAX_COMMENT) || !CATEGORIES.includes(c.category)) return null;
  // the list links to it, so only an address on this site
  if (!text(c.page, 200) || !/^\/(?!\/)[\w\-./%]*$/.test(c.page)) return null;
  return {
    page: c.page,
    name: c.name,
    where: c.where,
    category: c.category,
    text: c.text.replace(/\r\n?/g, '\n').trim(),
    anchor: { path: a.path, tag: a.tag, print: a.print, nth: a.nth },
  };
}

/** The file after one action. `message` is null when there is nothing to change; the whole result is null for a bad request. */
export function applyAction(before: CommentFile | undefined, action: any, now: string): { file: CommentFile; message: string | null } | null {
  const file = before ?? { next: 1, comments: [] };
  const { comments } = file;

  if (action?.action === 'add') {
    const comment = clean(action.comment);
    if (!comment) return null;
    const id = file.next;
    return { file: { next: id + 1, comments: [...comments, { id, ...comment, done: false, created: now }] }, message: `add C${id}` };
  }

  if (!whole(action?.id)) return null;
  const { id } = action;
  const found = comments.find((c) => c.id === id);
  if (action.action === 'done' && typeof action.done === 'boolean') {
    if (!found || found.done === action.done) return { file, message: null };
    return {
      file: { ...file, comments: comments.map((c) => (c === found ? { ...c, done: action.done } : c)) },
      message: `${action.done ? 'done' : 'reopen'} C${id}`,
    };
  }
  if (action.action === 'delete')
    return found ? { file: { ...file, comments: comments.filter((c) => c !== found) }, message: `delete C${id}` } : { file, message: null };
  return null;
}
