// Small helpers for building the editor's own elements.

export type Child = Node | string | false | null | undefined;
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, props: Record<string, any> = {}, ...children: Child[]) {
  const element = document.createElement(tag);
  for (const [name, value] of Object.entries(props)) {
    if (name.startsWith('on')) element.addEventListener(name.slice(2), value);
    else if (name in element) (element as any)[name] = value;
    else element.setAttribute(name, value);
  }
  element.append(...children.filter((c): c is Node | string => !!c));
  return element;
}
export const button = (text: string, onclick: () => void, className = 'ed-button') => h('button', { type: 'button', className, onclick }, text);
export const problemLine = () => h('p', { className: 'ed-problem', role: 'alert' });

export const icon = (paths: string) =>
  h('span', {
    className: 'ed-icon',
    'aria-hidden': 'true',
    innerHTML: `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`,
  });

export const CHECK = '<path d="M4 12.5l5 5L20 6.5"/>';
export const REOPEN = '<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>';
export const TRASH = '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>';
/** Comments: in the bar and on the page */
export const BUBBLE = '<path d="M20 15a3 3 0 0 1-3 3H9l-5 4V6a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3z"/>';

export const store = {
  get: (area: Storage, key: string) => {
    try {
      return area.getItem(key);
    } catch {
      return null;
    }
  },
  set: (area: Storage, key: string, value: string | null) => {
    try {
      if (value === null) area.removeItem(key);
      else area.setItem(key, value);
    } catch {
      // storage blocked: edits still work until the page is closed
    }
  },
};
