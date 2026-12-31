// Which element a comment is about: choosing it with the pointer, naming it, and finding it again later.
import type { Anchor } from './comments.ts';
import words from './words.json';

const MEDIA = 'img, video, canvas, svg';
const INLINE = 'edit-text, edit-value, span, strong, em, b, i, br, svg *';
const SECTION = 'section, header, footer, nav, body > div';
const ALL = 'html, body, main';

const wording = (element: Element) => (element.textContent ?? '').replace(/\s+/g, ' ').trim();
const short = (text: string, max = 40) => (text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text);
const holds = (element: Element, x: number, y: number) => {
  const box = element.getBoundingClientRect();
  return x >= box.left && x <= box.right && y >= box.top && y <= box.bottom;
};

/* ---------- Choosing ---------- */

/** A word inside a button means the button, and a word in a heading means the heading. */
function whole(element: Element): Element {
  let found = element;
  while (found.matches(INLINE) && found.parentElement && !found.parentElement.matches(ALL)) {
    const parent = found.parentElement;
    if (!found.matches('svg *') && wording(parent) !== wording(found)) break;
    found = parent;
  }
  return found.matches('svg') ? (found.closest('a, button') ?? found) : found;
}

/** The element under the pointer. `text` is the text there, which a link may cover. */
export function elementAt(x: number, y: number, text: Element | null, ours: Element): Element | null {
  if (text) return whole(text);
  // a card's link can stretch over the whole card: look underneath it
  const stack = document.elementsFromPoint(x, y).filter((e) => !ours.contains(e) && holds(e, x, y) && !e.matches(ALL));
  if (!stack.length) return null;
  // photos often lie behind see-through layers
  for (const element of stack) {
    if (element.matches(MEDIA)) return whole(element);
    if (element.matches('svg *')) return whole(element);
    const { backgroundColor, backgroundImage } = getComputedStyle(element);
    if (element.matches('a, button, input, textarea, select') || backgroundImage.includes('url(')) break;
    if (!/^transparent$|, 0\)$|\/ 0\)$/.test(backgroundColor)) break;
  }
  return whole(stack[0]);
}

/** The next element outwards that looks different, or null at the section. */
export function larger(element: Element): Element | null {
  const box = element.getBoundingClientRect();
  if (element.matches(SECTION) && element.parentElement?.matches(ALL)) return null;
  for (let parent = element.parentElement; parent && !parent.matches(ALL); parent = parent.parentElement) {
    const outer = parent.getBoundingClientRect();
    const same = Math.abs(outer.width - box.width) < 8 && Math.abs(outer.height - box.height) < 8;
    if (parent.matches('edit-text, .container') || (same && !parent.matches(SECTION))) continue;
    return parent;
  }
  return null;
}

/* ---------- Naming ---------- */

/** `kind` and `content` are for showing it now, `name` and `where` are kept with the comment. */
export function describe(element: Element): { kind: string; content: string; name: string; where: string } {
  const names = words.comments.elements;
  const label = element.getAttribute('aria-label') ?? '';
  const heading = element.querySelector('h1, h2, h3, h4');
  const [kind, content] = ((): [string, string] => {
    if (element.matches('svg')) return [names.icon, ''];
    if (element.matches(MEDIA)) return [names.photo, element.getAttribute('alt') ?? ''];
    if (element.matches('button, .btn, summary')) return [names.button, label || wording(element)];
    if (element.matches('a')) return [names.link, wording(element) || label];
    if (element.matches('h1, h2, h3, h4, h5, h6')) return [names.heading, wording(element)];
    if (element.matches('input, textarea, select')) return [names.field, wording(element.closest('label') ?? element) || element.getAttribute('placeholder') || label];
    if (element.matches('footer')) return [names.footer, ''];
    if (element.matches('header, nav')) return [names.menu, ''];
    if (element.matches('section')) return [names.section, heading ? wording(heading) : ''];
    if (heading) return [names.area, wording(heading)];
    return [element.querySelector(`div, p, li, ${MEDIA}`) ? names.area : names.text, wording(element)];
  })();
  const name = content ? `${kind}: ${short(content)}` : kind;

  const around = element.closest('section, footer, header');
  const title = around?.querySelector('h1, h2, h3');
  let where = title && title !== element ? short(wording(title), 60) : '';
  if (!around || around === element) where = '';
  else if (around.matches('footer')) where = names.footer;
  else if (around.matches('header') && !title) where = names.menu;
  return { kind, content: short(content, 160), name, where };
}

/* ---------- Finding it again ---------- */

/** What is in the element. Text keys stay the same when the wording changes. */
function print(element: Element): string {
  const marked = [element, ...element.querySelectorAll('edit-text, [data-note]')]
    .map((e) => (e.matches('edit-text') ? (e as HTMLElement).dataset.key : (e as HTMLElement).dataset?.note))
    .filter(Boolean);
  if (marked.length) return `text:${[...new Set(marked)].slice(0, 3).join(',')}`;
  const photo = element.matches('img') ? element : element.querySelector('img');
  if (photo) return `photo:${(photo.getAttribute('src') ?? '').slice(0, 300)}`;
  const copy = element.cloneNode(true) as Element;
  copy.querySelectorAll('time, style, script').forEach((e) => e.remove()); // the clock never stands still
  const text = element.matches('time') ? '' : wording(copy).slice(0, 80);
  return text && `words:${text}`;
}

function pathOf(element: Element): string {
  const steps: string[] = [];
  for (let at: Element | null = element; at; at = at.parentElement) {
    if (at === document.body) {
      steps.unshift('body');
      break;
    }
    if (at.id) {
      steps.unshift(`#${CSS.escape(at.id)}`);
      break;
    }
    const alike = [...(at.parentElement?.children ?? [])].filter((e) => e.localName === at!.localName);
    steps.unshift(`${CSS.escape(at.localName)}:nth-of-type(${alike.indexOf(at) + 1})`);
  }
  return steps.join(' > ');
}

const alike = (tag: string, mark: string) =>
  [...document.body.querySelectorAll(CSS.escape(tag))].filter((e) => !e.closest('#site-editor') && print(e) === mark);

export function anchorOf(element: Element): Anchor {
  const mark = print(element);
  return { path: pathOf(element), tag: element.localName, print: mark, nth: mark ? alike(element.localName, mark).indexOf(element) : 0 };
}

/** The element, or null when it has changed too much to be sure. */
export function findAnchor({ path, tag, print: mark, nth }: Anchor): Element | null {
  let there: Element | null = null;
  try {
    there = document.querySelector(path);
  } catch {
    // not a path this browser understands: go by what is in it
  }
  if (there && there.localName === tag && print(there) === mark) return there;
  if (!mark) return null;
  const same = alike(tag, mark);
  return same[nth] ?? (same.length === 1 ? same[0] : null);
}
