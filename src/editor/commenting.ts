// Comments on the page: choosing an element, writing a comment, pins and the list.
import { fill } from '../i18n/format.ts';
import { anchorOf, describe, elementAt, findAnchor, larger } from './anchor.ts';
import { CATEGORIES, MAX_COMMENT, type Action, type Category, type Comment } from './comments.ts';
import { BUBBLE, button, CHECK, h, icon, problemLine, REOPEN, store, TRASH, type Child } from './dom.ts';
import words from './words.json';

const API = '/api/comments';
/** The comment to show after opening its page */
const SHOW = 'editor-comment-show';
/** Set as well when it was chosen from the list of all pages, to carry on there */
const FROM_ALL = 'editor-comments-all';
const ALL_PAGES = '';
const text = words.comments;

const page = location.pathname.replace(/\/*$/, '/');
/** "/results/a-case/" -> "Results › A case" */
const pageName = (path: string) =>
  path
    .split('/')
    .filter(Boolean)
    .map((part) => part.replace(/-/g, ' '))
    .map((part) => (part === 'rfq' ? 'RFQ' : part[0].toUpperCase() + part.slice(1)))
    .join(' › ') || text.home;

/** Numbers are never used again. The C keeps them apart from other numbered lists. */
const idOf = (comment: Comment) => `C${comment.id}`;
/** "31 Dec, 4:05pm" */
const timeOf = ({ created }: Comment) => {
  const date = new Date(created);
  const time = date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }).replace(/\s/g, '').toLowerCase();
  return `${date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}, ${time}`;
};

interface Editor {
  root: HTMLElement;
  request: (url: string, init?: { method?: string; body?: string }) => Promise<{ status: number; body: any }>;
  problemText: (error: string) => string;
  openPanel: (title: string, where: string, body: Child[], foot: Child[], source: Element | null, kind: 'comment' | 'comments') => void;
  closePanel: () => void;
  /** Moves the panel to the side where it does not cover the element. */
  beside: (element: Element) => void;
  showStatus: (text: string, problem?: boolean) => void;
  textAt: (e: MouseEvent) => HTMLElement | null;
  onCount: (open: number) => void;
}

export function createCommenting(editor: Editor) {
  const { root, openPanel, closePanel, beside, showStatus } = editor;
  let on = false;
  let comments: Comment[] = [];
  let failed: string | null = null;
  let listed = false;
  let hovered: Element | null = null;
  let picked: Element | null = null;
  // kept when the panel closes, so a stray click does not lose the wording
  let draft: { text: string; category: Category } = { text: '', category: 'change' };

  /* ---------- Server ---------- */

  function receive({ status, body }: { status: number; body: any }): string | null {
    // the text editor's own messages promise that edits are kept, which is not so here
    if (status !== 200) return ['passcode', 'off', 'setup', 'busy'].includes(body.error) ? editor.problemText(body.error) : text.failed;
    comments = body.comments;
    placePins();
    editor.onCount(comments.filter((c) => !c.done).length);
    return null;
  }
  const load = async () => (failed = receive(await editor.request(API)));
  const send = async (action: Action) => receive(await editor.request(API, { method: 'POST', body: JSON.stringify(action) }));

  /* ---------- Outlines and pins ---------- */

  const hoverBox = h('div', { className: 'ed-outline', hidden: true });
  const pickBox = h('div', { className: 'ed-outline is-picked', hidden: true });
  const pinBox = h('div', {});
  root.append(h('div', { className: 'ed-marks' }, hoverBox, pickBox, pinBox));

  // one for each element, however many comments it has
  let pins: { comments: Comment[]; element: Element | null; pin: HTMLElement }[] = [];
  let lookAgain = 0;

  function placePins() {
    pins = [];
    for (const comment of comments.filter((c) => c.page === page && !c.done)) {
      const element = findAnchor(comment.anchor);
      const same = element && pins.find((p) => p.element === element);
      if (same) same.comments.push(comment);
      else {
        const pin = h('button', { type: 'button', className: 'ed-pin', hidden: true, 'aria-label': fill(text.pin, { name: comment.name }), onclick: () => showList(comment.id) }, icon(BUBBLE));
        pins.push({ comments: [comment], element, pin });
      }
    }
    pinBox.replaceChildren(...pins.map((p) => p.pin));
  }

  const seen = (element: Element | null): element is Element =>
    !!element && element.isConnected && element.getClientRects().length > 0 && element.checkVisibility({ visibilityProperty: true });
  const set = (element: HTMLElement, name: 'left' | 'top' | 'width' | 'height', value: number) => {
    const size = `${Math.round(value)}px`;
    if (element.style[name] !== size) element.style[name] = size;
  };
  function frame(box: HTMLElement, element: Element | null) {
    box.hidden = !seen(element);
    if (!element || box.hidden) return;
    const { left, top, width, height } = element.getBoundingClientRect();
    set(box, 'left', Math.max(left - 5, 1));
    set(box, 'top', top - 5);
    set(box, 'width', Math.min(left + width + 5, document.documentElement.clientWidth - 1) - Math.max(left - 5, 1));
    set(box, 'height', height + 10);
  }

  // follows scrolling, animations and layout changes for as long as there is something to show
  let running = false;
  function follow() {
    running = on || listed || !!picked;
    frame(hoverBox, on && hovered !== picked ? hovered : null);
    frame(pickBox, picked);
    const now = Date.now();
    // parts of the page arrive later, such as the chat button
    if (now > lookAgain) {
      lookAgain = now + 1000;
      for (const p of pins) if (!p.element?.isConnected) p.element = findAnchor(p.comments[0].anchor);
    }
    for (const { element, pin } of pins) {
      pin.hidden = !(on || listed) || !seen(element);
      if (!element || pin.hidden) continue;
      const { right, top } = element.getBoundingClientRect();
      set(pin, 'left', Math.max(4, Math.min(right - 15, document.documentElement.clientWidth - 34)));
      set(pin, 'top', top - 15);
    }
    if (running) requestAnimationFrame(follow);
  }
  const start = () => {
    if (!running) follow();
  };

  /* ---------- Writing a comment ---------- */

  const kindLine = h('p', { className: 'ed-card-title' });
  const contentLine = h('p', { className: 'ed-card-text' });
  const photo = h('img', { className: 'ed-card-photo', alt: '' });
  const largerButton = button(text.larger, () => pick(larger(picked!)!), 'ed-link');
  const problem = problemLine();
  const choices = CATEGORIES.map((category) =>
    h('button', { type: 'button', onclick: () => choose(category) }, text.categories[category]),
  );
  const field = h('textarea', {
    className: 'ed-field',
    rows: 4,
    maxLength: MAX_COMMENT,
    oninput: () => {
      draft.text = field.value;
      problem.textContent = '';
    },
  });
  const postButton = button(text.post, post, 'ed-button ed-button--main');
  let writing = false;

  function choose(category: Category) {
    draft.category = category;
    choices.forEach((c, i) => c.setAttribute('aria-pressed', String(CATEGORIES[i] === category)));
  }

  function pick(element: Element) {
    if (!writing) {
      field.value = draft.text;
      problem.textContent = '';
      choose(draft.category);
      openPanel(
        text.title,
        pageName(page),
        [
          h(
            'div',
            { className: 'ed-label' },
            text.selected,
            h('div', { className: 'ed-card' }, h('div', { 'aria-live': 'polite' }, kindLine, photo, contentLine), largerButton),
          ),
          h('div', { className: 'ed-label', role: 'group', 'aria-label': text.category }, text.category, h('div', { className: 'ed-choices' }, ...choices)),
          h('label', { className: 'ed-label' }, text.label, field),
          problem,
          h('p', { className: 'ed-hint' }, text.public),
        ],
        [button(text.cancel, cancel, 'ed-link'), postButton],
        element,
        'comment',
      );
      writing = true;
      field.focus({ preventScroll: true });
    }
    picked = element;
    const { kind, content, where } = describe(element);
    kindLine.textContent = kind;
    photo.hidden = !(element instanceof HTMLImageElement);
    // the photo shows what it is; the section's heading could be taken for its caption
    contentLine.textContent = content || (photo.hidden ? where : '');
    if (element instanceof HTMLImageElement) photo.src = element.currentSrc || element.src;
    largerButton.hidden = !larger(element);
    if (largerButton.hidden && document.activeElement === largerButton) field.focus({ preventScroll: true });
    beside(element);
    start();
  }

  function cancel() {
    draft = { text: '', category: 'change' };
    closePanel();
  }

  async function post() {
    if (!draft.text.trim()) {
      problem.textContent = text.empty;
      return field.focus();
    }
    const element = picked!;
    if (!element.isConnected) {
      problem.textContent = text.gone;
      return;
    }
    const sent = draft.text;
    const { name, where } = describe(element);
    postButton.disabled = true;
    postButton.textContent = text.posting;
    const error = await send({ action: 'add', comment: { page, name, where, category: draft.category, text: sent, anchor: anchorOf(element) } });
    postButton.disabled = false;
    postButton.textContent = text.post;
    if (error) {
      problem.textContent = error;
      if (!writing) showStatus(error, true);
      return;
    }
    // typed further while posting: that part is not posted yet
    if (draft.text === sent) {
      draft = { text: '', category: 'change' };
      if (writing) closePanel();
    }
    showStatus(text.posted);
  }

  /* ---------- The list ---------- */

  /** The page whose comments are listed, or all of them */
  let tab = ALL_PAGES;
  let current = 0;
  let deleting = 0;
  const list = h('div', { className: 'ed-comments' });

  function item(comment: Comment) {
    const { id, done } = comment;
    const here = comment.page === page;
    const element = here ? findAnchor(comment.anchor) : null;
    // comments about the same element light up together
    const lit = current === id || (!!picked && element === picked);
    const act = async (action: Action, control: HTMLButtonElement) => {
      control.disabled = true;
      const error = await send(action);
      if (error) showStatus(error, true);
      deleting = 0;
      if (action.action === 'delete' && !error && current === id) select(0, null);
      if (!listed) return;
      draw();
      (list.querySelector<HTMLElement>(`[data-comment="${id}"]`) ?? activeTab())?.focus({ preventScroll: true });
    };
    const action = (label: string, paths: string, onclick: () => void) =>
      h('button', { type: 'button', className: 'ed-action', title: label, 'aria-label': `${label}: ${idOf(comment)}`, onclick }, icon(paths));
    const toggle: HTMLButtonElement = action(done ? text.reopen : text.done, done ? REOPEN : CHECK, () => act({ action: 'done', id, done: !done }, toggle));
    // the first press only asks, in words
    const remove: HTMLButtonElement =
      deleting === id
        ? h('button', { type: 'button', className: 'ed-sure', onclick: () => act({ action: 'delete', id }, remove) }, text.sure)
        : action(text.delete, TRASH, () => {
            deleting = id;
            draw();
            list.querySelector<HTMLElement>('.ed-sure')?.focus({ preventScroll: true });
          });
    return h(
      'li',
      { className: `ed-comment${done ? ' is-done' : ''}${lit ? ' is-current' : ''}` },
      h('span', { className: 'ed-id' }, idOf(comment)),
      h('span', { className: 'ed-tag' }, done ? text.isDone : text.categories[comment.category]),
      h(
        'button',
        { type: 'button', className: 'ed-comment-main', 'data-comment': id, onclick: () => show(id) },
        h('span', { className: 'ed-where' }, [comment.name, comment.where].filter(Boolean).join(' · ')),
        h('span', { className: 'ed-comment-text' }, comment.text),
        here && !done && !element && h('span', { className: 'ed-hint' }, text.changed),
      ),
      h('p', { className: 'ed-meta' }, pageName(comment.page), h('span', { className: 'ed-divider' }), h('span', {}, timeOf(comment))),
      h('div', { className: 'ed-actions' }, toggle, remove),
    );
  }

  const activeTab = () => list.querySelector<HTMLElement>('[aria-selected="true"]');

  function draw() {
    const pages = [...new Set(comments.map((c) => c.page))].sort((a, b) => pageName(a) === text.home ? -1 : pageName(b) === text.home ? 1 : a.localeCompare(b));
    // the last comment of the page may just have been deleted
    if (!pages.includes(tab)) tab = ALL_PAGES;
    const tabs = [ALL_PAGES, ...pages];
    const on = (of: string) => comments.filter((c) => of === ALL_PAGES || c.page === of);
    const go = (to: string) => {
      tab = to;
      deleting = 0;
      draw();
      activeTab()!.focus();
    };
    const move = (e: KeyboardEvent) => {
      const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (!step) return;
      e.preventDefault();
      go(tabs[(tabs.indexOf(tab) + step + tabs.length) % tabs.length]);
    };
    const items = (of: string) => h('ul', { className: 'ed-list' }, ...on(of).sort((a, b) => Number(a.done) - Number(b.done) || a.id - b.id).map(item));

    const strip = list.querySelector('.ed-tabs')?.scrollLeft ?? 0;
    list.replaceChildren(
      h(
        'div',
        { className: 'ed-tabs', role: 'tablist', 'aria-label': text.list, onkeydown: move },
        ...tabs.map((of) =>
          h(
            'button',
            { type: 'button', role: 'tab', 'aria-selected': String(of === tab), tabIndex: of === tab ? 0 : -1, onclick: () => go(of) },
            `${of === ALL_PAGES ? text.everywhere : pageName(of)} (${on(of).filter((c) => !c.done).length})`,
          ),
        ),
      ),
      h(
        'div',
        { className: 'ed-groups', role: 'tabpanel' },
        ...(failed
          ? [h('p', { className: 'ed-problem' }, failed), button(text.retry, () => load().then(() => listed && draw()))]
          : !comments.length
            ? [h('p', { className: 'ed-hint' }, text.none)]
            : (tab === ALL_PAGES ? pages : [tab]).map((of) => h('section', { 'aria-label': pageName(of) }, items(of)))),
      ),
    );
    list.querySelector('.ed-tabs')!.scrollLeft = strip;
  }

  function select(id: number, element: Element | null) {
    current = id;
    picked = element;
    start();
  }

  /** Goes to the element of a comment, on its own page. */
  function show(id: number) {
    const comment = comments.find((c) => c.id === id);
    if (!comment) return;
    if (comment.page !== page) {
      store.set(sessionStorage, SHOW, String(id));
      store.set(sessionStorage, FROM_ALL, tab === ALL_PAGES ? '1' : null);
      location.href = comment.page;
      return;
    }
    const element = findAnchor(comment.anchor);
    for (let at = element?.parentElement; at; at = at.parentElement) if (at instanceof HTMLDetailsElement) at.open = true;
    deleting = 0;
    select(id, element);
    draw();
    const row = list.querySelector<HTMLElement>(`[data-comment="${id}"]`);
    row?.focus({ preventScroll: true });
    row?.closest('li')!.scrollIntoView({ block: 'nearest' });
    if (!element) return showStatus(text.changed);
    if (!seen(element)) return showStatus(text.hidden);
    beside(element);
    const box = element.getBoundingClientRect();
    // on a phone the list covers the lower part of the screen
    const space = innerWidth <= 700 ? innerHeight * 0.38 : innerHeight;
    const top = box.top - Math.max(space <= 400 ? 70 : 110, (space - box.height) / 2);
    scrollBy({ top, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }

  function showList(id = 0, all = false) {
    deleting = 0;
    tab = all ? ALL_PAGES : page;
    openPanel(text.list, '', [list], [], null, 'comments');
    listed = true;
    draw();
    start();
    activeTab()!.focus();
    if (id) show(id);
    // somebody else may have commented since this page was opened
    else load().then(() => listed && !deleting && draw());
  }

  /* ---------- Pointer ---------- */

  const under = (e: MouseEvent) =>
    // pressing Enter on a button is a click without a position
    e.type === 'click' && e.detail === 0 ? (e.target as Element) : elementAt(e.clientX, e.clientY, editor.textAt(e), root);

  document.addEventListener('pointermove', (e) => {
    if (on) hovered = e.pointerType === 'mouse' && !root.contains(e.target as Node) ? under(e) : null;
  });
  document.documentElement.addEventListener('pointerleave', () => (hovered = null));
  // menus, fields and dragging would react before the click
  document.addEventListener('mousedown', (e) => on && !root.contains(e.target as Node) && e.preventDefault(), true);

  return {
    setOn(value: boolean) {
      on = value;
      hovered = null;
      start();
    },
    click(e: MouseEvent) {
      const element = under(e);
      if (element) pick(element);
    },
    /** The panel was closed or is about to show something else. */
    closed() {
      writing = false;
      listed = false;
      picked = null;
      current = 0;
    },
    showList: () => showList(),
    async begin() {
      await load();
      const id = Number(store.get(sessionStorage, SHOW));
      store.set(sessionStorage, SHOW, null);
      const all = store.get(sessionStorage, FROM_ALL) === '1';
      store.set(sessionStorage, FROM_ALL, null);
      if (id) showList(id, all);
    },
  };
}
