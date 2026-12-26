// Finds the marked text on the page when it loads, removes the invisible markers and
// remembers where each text is, so it can be clicked and redrawn.
import { hasMarks, parse, plain, tokens, type Part } from './marks.ts';
import { pieces } from './markup.ts';

/** Elements of one text as they were built, copied when it is redrawn. */
interface Templates {
  tags: Map<string, Element>;
  notes: Map<string, HTMLElement>;
  values: Map<string, Node[]>;
}
/** Text that is not on the page itself: an attribute, the page title or a menu option. */
interface Slot {
  parts: Part[];
  set: (text: string) => void;
}

export const onPage = new Map<string, HTMLElement[]>();
const slots = new Map<string, Slot[]>();
/** Texts the page's scripts use. They change only after a rebuild. */
const scripted = new Set<string>();
const templates = new WeakMap<HTMLElement, Templates>();

const VISIBLE_ATTRIBUTES = new Set(['alt', 'aria-label', 'placeholder', 'title', 'content']);
// copies of text for search and sorting, and notes about photos: nothing to edit there
const COPIES = new Set(['data-name', 'data-title', 'data-image-needed']);

const add = <T>(map: Map<string, T[]>, key: string, value: T) => map.set(key, [...(map.get(key) ?? []), value]);
const keysIn = (parts: Part[]): string[] =>
  parts.flatMap((p) => (typeof p === 'string' ? [] : [...(p.key[0] === '=' ? [] : [p.key]), ...keysIn(p.parts)]));

function addSlot(parts: Part[], set: Slot['set']) {
  set(plain(parts));
  for (const key of new Set(keysIn(parts))) add(slots, key, { parts, set });
}

/** Wraps each marked text in <edit-text>, and each filled-in value in <edit-value>. */
function wrapChildren(parent: Element) {
  const result = document.createDocumentFragment();
  let here: Node = result;
  for (const node of [...parent.childNodes]) {
    if (node.nodeType !== Node.TEXT_NODE || !hasMarks(node.nodeValue!)) {
      here.appendChild(node);
      continue;
    }
    for (const token of tokens(node.nodeValue!)) {
      if (token.type === 'text') here.appendChild(document.createTextNode(token.text));
      else if (token.type === 'close') here = here === result ? here : here.parentNode!;
      else {
        const value = token.key[0] === '=';
        const element = document.createElement(value ? 'edit-value' : 'edit-text');
        element.dataset.key = value ? token.key.slice(1) : token.key;
        here.appendChild(element);
        here = element;
      }
    }
  }
  parent.replaceChildren(result);
}

export function scan() {
  for (const element of document.querySelectorAll<HTMLElement>('*')) {
    for (const { name, value } of [...element.attributes]) {
      if (!hasMarks(value)) continue;
      const parts = parse(value);
      if (VISIBLE_ATTRIBUTES.has(name)) addSlot(parts, (text) => element.setAttribute(name, text));
      else {
        element.setAttribute(name, plain(parts));
        if (!COPIES.has(name)) keysIn(parts).forEach((key) => scripted.add(key));
      }
    }
  }

  const parents = new Set<Element>();
  const walker = document.createTreeWalker(document.documentElement, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) if (hasMarks(walker.currentNode.nodeValue!)) parents.add(walker.currentNode.parentElement!);
  for (const parent of parents) {
    if (parent.matches('title, option')) addSlot(parse(parent.textContent!), (text) => (parent.textContent = text));
    else wrapChildren(parent);
  }

  for (const element of document.querySelectorAll<HTMLElement>('edit-text')) {
    add(onPage, element.dataset.key!, element);
    const mine = <T extends Element>(selector: string) =>
      [...element.querySelectorAll<T>(selector)].filter((e) => e.parentElement!.closest('edit-text') === element);
    templates.set(element, {
      tags: new Map(mine('[data-tag]').map((e) => [e.getAttribute('data-tag')!, e.cloneNode(false) as Element])),
      notes: new Map(mine<HTMLElement>('[data-note]').map((e) => [e.dataset.note!, e])),
      values: new Map(mine<HTMLElement>('edit-value').map((e) => [e.dataset.key!, [...e.childNodes]])),
    });
  }
}

/** Draws a text on the page, everywhere it appears. */
export function draw(key: string, raw: string, textOf: (key: string) => string) {
  for (const element of onPage.get(key) ?? []) {
    const { tags, notes, values } = templates.get(element)!;
    const result = document.createDocumentFragment();
    let here: Node = result;
    for (const { type, value } of pieces(raw)) {
      if (type === 'text') here.appendChild(document.createTextNode(value));
      else if (type === 'break') here.appendChild(document.createElement('br'));
      else if (type === 'open') here = here.appendChild(tags.get(value)?.cloneNode(false) ?? document.createElement('strong'));
      else if (type === 'close') here = here === result ? here : here.parentNode!;
      else if (type === 'note') {
        const note = notes.get(value);
        if (note) here.appendChild(note);
      } else {
        const wrapper = document.createElement('edit-value');
        wrapper.dataset.key = value;
        wrapper.append(...(values.get(value) ?? []));
        here.appendChild(wrapper);
      }
    }
    // unchanged text stays as it is, so animations do not restart
    const drawn = document.createElement('div');
    drawn.append(result);
    if (drawn.innerHTML !== element.innerHTML) element.replaceChildren(...drawn.childNodes);
  }

  for (const slot of slots.get(key) ?? []) {
    const write = (parts: Part[]): string =>
      parts
        .map((part) => {
          if (typeof part === 'string') return part;
          if (part.key[0] === '=') return write(part.parts);
          const inside = (name: string) => part.parts.find((p) => typeof p !== 'string' && p.key === `=${name}`);
          return pieces(textOf(part.key))
            .map((p) => {
              const value = p.type === 'value' && inside(p.value);
              return p.type === 'text' ? p.value : value ? write([value]) : '';
            })
            .join('');
        })
        .join('');
    slot.set(write(slot.parts));
  }
}

/** Every element that shows a note, or used to before it was answered. */
const noteElements = new Map<string, HTMLElement[]>();
const legends = new Set(['about.companyFacts', 'about.network', 'results.facts']);

export function drawNote(id: string, note: string, answer: true | string | null) {
  if (!noteElements.has(id))
    noteElements.set(id, [...document.querySelectorAll<HTMLElement>('[data-note]')].filter((e) => e.dataset.note === id));
  for (const element of noteElements.get(id)!) {
    element.hidden = answer === true;
    element.className = (typeof answer === 'string' ? element.dataset.answerClass : element.dataset.tagClass) ?? '';
    element.textContent = typeof answer === 'string' ? answer : note;
    // "Company facts are sample until confirmed" goes away as a whole
    if (legends.has(id)) element.closest<HTMLElement>('edit-text')!.hidden = answer === true;
  }
}

/** Texts of this page that cannot be clicked right now. */
export function unreachable(): { key: string; later: boolean }[] {
  const visible = (key: string) =>
    (onPage.get(key) ?? []).some((e) => !e.closest('.sr-only') && e.getClientRects().length > 0 && e.checkVisibility({ visibilityProperty: true }));
  const later = (key: string) => !onPage.has(key) && !slots.has(key);
  return [...new Set([...slots.keys(), ...scripted, ...onPage.keys()])].filter((key) => !visible(key)).map((key) => ({ key, later: later(key) }));
}

/** The text of a filled-in value such as {count}, for showing in the editor. */
export function valueText(key: string, name: string): string {
  for (const element of onPage.get(key) ?? []) {
    const nodes = templates.get(element)!.values.get(name);
    if (nodes) return nodes.map((n) => n.textContent).join('');
  }
  return `{${name}}`;
}
