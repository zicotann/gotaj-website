// The staging editor: passcode, click-to-edit slide-over, list of changes and saving.
// Comments are in commenting.ts.
// Only loaded when the site is built with SITE_EDITOR=1.
import { fill, plural } from '../i18n/format.ts';
import { createCommenting } from './commenting.ts';
import { BUBBLE, button, h, icon, problemLine, store, type Child } from './dom.ts';
import css from './editor.css?inline';
import { createField } from './field.ts';
import { checkAnswer, pieces } from './markup.ts';
import type { Change } from './save.ts';
import { draw, drawNote, scan, unreachable, valueText } from './scan.ts';
import words from './words.json';

// first of all: the page's own scripts must not see the markers
scan();

type Value = true | string | null;
type Draft = { from: Value; to: Value; conflict?: boolean };

const language = document.documentElement.lang;
const build = document.querySelector<HTMLMetaElement>('meta[name="site-build"]')!.content;
const API = '/api/editor';
const PASSCODE = 'editor-passcode';
const MODE = 'editor-mode';
const MINIMIZED = 'editor-minimized';
const SAVED = 'editor-saved';
const DRAFTS = `editor-drafts-${language}`;

let texts: Record<string, string> = {};
let notes: Record<string, { note: string; answer: Value }> = {};
let drafts: Record<string, Draft> = {};
type Mode = 'edit' | 'comment' | 'use';
let mode: Mode = 'use';
let saving = false;

/* ---------- Small helpers ---------- */

const PENCIL = '<path d="M4 20l1-4L16.5 4.5a2.1 2.1 0 0 1 3 3L8 19z"/><path d="M14.5 6.5l3 3"/>';
const POINTER = '<path d="M5 3l14 8-6.2 1.8L9.5 19z"/>';
const DISK = '<path d="M5 3h11l5 5v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M7 3v5h8V3M7 21v-7h10v7"/>';
const SPINNER = '<path d="M21 12a9 9 0 1 1-9-9"/>';
const SHRINK = '<path d="M4 14h6v6M20 10h-6V4M14 10l7-7M3 21l7-7"/>';
const ENLARGE = '<path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/>';

/** "about.glance.title" -> "About › Glance › Title" */
const nameOf = (key: string) =>
  key
    .replace(/^note:/, '')
    .split('.')
    .filter((part) => part !== 'items')
    .map((part) => (/^\d+$/.test(part) ? String(Number(part) + 1) : part.replace(/([A-Z])/g, ' $1').replace(/-/g, ' ').toLowerCase()))
    .map((part) => part[0].toUpperCase() + part.slice(1))
    .join(' › ');

const savedValue = (key: string): Value => (key.startsWith('note:') ? (notes[key.slice(5)]?.answer ?? null) : texts[key]);
const valueOf = (key: string): Value => (key in drafts ? drafts[key].to : savedValue(key));
const textOf = (key: string) => String(valueOf(key) ?? '');
/** Wording without tags, for lists */
const preview = (key: string, value: Value) => {
  if (value === true) return words.changes.removed;
  if (value === null) return notes[key.slice(5)]?.note ?? '';
  return pieces(value)
    .map((p) => (p.type === 'text' ? p.value : p.type === 'break' ? ' ' : p.type === 'value' ? valueText(key, p.value) : ''))
    .join('');
};

const redraw = (key: string) => {
  if (key.startsWith('note:')) drawNote(key.slice(5), notes[key.slice(5)].note, valueOf(key));
  else draw(key, textOf(key), textOf);
};

/* ---------- Changes ---------- */

const persist = () => store.set(localStorage, DRAFTS, Object.keys(drafts).length ? JSON.stringify(drafts) : null);

function change(key: string, to: Value) {
  const from = key in drafts ? drafts[key].from : savedValue(key);
  if (to === savedValue(key)) delete drafts[key];
  else drafts[key] = { ...drafts[key], from, to };
  persist();
  redraw(key);
  updateBar();
}

/* ---------- Server ---------- */

async function request(url: string, init: { method?: string; body?: string } = {}, passcode = store.get(sessionStorage, PASSCODE) ?? '') {
  let response: Response;
  try {
    // header values must be plain characters
    const safe = /^[\x20-\x7e]*$/.test(passcode) ? passcode : '';
    response = await fetch(url, { ...init, headers: { 'x-editor-passcode': safe } });
  } catch {
    return { status: 0, body: { error: 'offline' } as any };
  }
  const body = await response.json().catch(() => ({ error: response.status === 429 ? 'busy' : response.status === 404 ? 'off' : 'github' }));
  return { status: response.status, body };
}
const problemText = (error: string) => (words.problems as Record<string, string>)[error] ?? words.problems.github;

async function unlock(passcode: string): Promise<string | null> {
  const { status, body } = await request(`${API}?lang=${language}`, {}, passcode);
  if (status !== 200) return body.error ?? 'github';
  store.set(sessionStorage, PASSCODE, passcode);
  ({ texts, notes } = body);

  // unsaved edits from last time, unless the text is gone or somebody else changed it
  try {
    drafts = JSON.parse(store.get(localStorage, DRAFTS) ?? '{}');
  } catch {
    drafts = {};
  }
  for (const [key, draft] of Object.entries(drafts)) {
    const known = key.startsWith('note:') ? key.slice(5) in notes : key in texts;
    if (!known || draft.to === savedValue(key)) delete drafts[key];
    else draft.conflict = draft.from !== savedValue(key);
  }
  persist();

  // the page may be older than the newest save
  Object.keys(notes).forEach((id) => redraw(`note:${id}`));
  Object.keys(texts).forEach(redraw);
  return null;
}

async function save() {
  if (saving) return;
  if (Object.values(drafts).some((d) => d.conflict)) {
    showStatus(words.status.conflict);
    return showChanges();
  }
  const sent = structuredClone(drafts);
  const changes: Change[] = Object.entries(sent).map(([key, { from, to }]) => ({ key, from, to }));
  if (!changes.length) return;
  saving = true;
  updateBar();
  // local editing reloads the page on save: show the message after that
  if (build === 'local') store.set(sessionStorage, SAVED, build);
  const { status, body } = await request(API, { method: 'POST', body: JSON.stringify({ lang: language, changes }) });
  saving = false;
  if (status !== 200) store.set(sessionStorage, SAVED, null);

  if (status === 200) {
    for (const [key, { to }] of Object.entries(sent)) {
      const stored = typeof to === 'string' ? to.trim() : to;
      if (key.startsWith('note:')) notes[key.slice(5)].answer = stored;
      else texts[key] = stored as string;
      // typed further while saving: that part is still unsaved
      if (drafts[key]?.to === to) delete drafts[key];
      else if (drafts[key]) drafts[key].from = stored;
    }
    persist();
    closePanel();
    if (body.count) {
      store.set(sessionStorage, SAVED, body.commit);
      waitForBuild(body.commit);
    } else showStatus(words.status.live);
  } else if (body.error === 'conflict') {
    for (const { key, current } of body.conflicts) {
      if (key.startsWith('note:')) notes[key.slice(5)].answer = current;
      else texts[key] = current;
      drafts[key].conflict = true;
    }
    persist();
    showStatus(words.status.conflict);
    showChanges();
  } else if (body.error === 'invalid') {
    showStatus(fill(words.problems.invalid, { names: body.invalid.map((i: { key: string }) => nameOf(i.key)).join(', ') }), true);
  } else if (body.error === 'passcode') {
    store.set(sessionStorage, PASSCODE, null);
    showPasscode(problemText('passcode'));
  } else showStatus(problemText(body.error), true);
  updateBar();
}

/** Checks this page until it was built from the saved commit. */
let waiting = 0;
function waitForBuild(commit: string) {
  const turn = ++waiting;
  const started = Date.now();
  if (build === commit) {
    // a moment later, because local editing may still reload the page
    setTimeout(() => store.set(sessionStorage, SAVED, null), 2000);
    return showStatus(words.status.live);
  }
  showStatus(words.status.saved);
  const check = async () => {
    if (turn !== waiting) return;
    if (!document.hidden) {
      const html = await fetch(location.pathname, { cache: 'no-store' }).then((r) => r.text()).catch(() => '');
      if (turn !== waiting) return;
      if (html.includes(`"${commit}"`)) {
        store.set(sessionStorage, SAVED, null);
        return showStatus(words.status.live);
      }
    }
    if (Date.now() - started > 8 * 60_000) {
      store.set(sessionStorage, SAVED, null);
      return showStatus(words.status.slow);
    }
    setTimeout(check, 10_000);
  };
  setTimeout(check, 10_000);
}

/* ---------- Bar ---------- */

const root = h('div', { id: 'site-editor' });
const status = h('p', { className: 'ed-status', role: 'status', hidden: true });
const modes = h('div', { className: 'ed-modes', role: 'group' });
const countButton = button('', () => showChanges(), 'ed-count ed-count--unsaved');
const commentsButton = button('', () => commenting.showList(), 'ed-count ed-count--comments');
const saveButton = button('', save, 'ed-button ed-button--main ed-save');
const bar = h(
  'div',
  { className: 'ed-bar', role: 'region', 'aria-label': words.bar.label, hidden: true },
  h('div', { className: 'ed-row' }, modes, saveButton),
  h('button', { type: 'button', className: 'ed-count ed-count--hidden', title: words.bar.otherHint, onclick: () => showOther() }, words.bar.other),
  countButton,
  commentsButton,
  h('button', { type: 'button', className: 'ed-minimize', title: words.bar.minimize, 'aria-label': words.bar.minimize, onclick: () => minimize(true) }, icon(SHRINK)),
);
// what is left of the bar while it is minimized
const showButton = h('button', { type: 'button', className: 'ed-show', title: words.bar.show, hidden: true, onclick: () => minimize(false) });

function minimize(on: boolean, focus = true) {
  store.set(sessionStorage, MINIMIZED, on ? '1' : null);
  bar.hidden = on;
  showButton.hidden = !on;
  if (focus) (on ? showButton : bar.querySelector<HTMLElement>('.ed-minimize')!).focus({ preventScroll: true });
}

let statusTimer = 0;
function showStatus(text: string, problem = false) {
  clearTimeout(statusTimer);
  status.textContent = text;
  status.classList.toggle('is-problem', problem);
  status.hidden = false;
  if (text === words.status.live || text === words.status.link || Object.values<unknown>(words.comments).includes(text)) statusTimer = window.setTimeout(() => (status.hidden = true), 6000);
}

function updateBar() {
  const count = Object.keys(drafts).length;
  const unsaved = count ? plural(words.bar.changes, count, 'en') : '';
  countButton.textContent = unsaved;
  countButton.hidden = !count;
  showButton.setAttribute('aria-label', [words.bar.show, unsaved].filter(Boolean).join(', '));
  showButton.replaceChildren(
    icon(MODES.find(([value]) => value === mode)![2]),
    words.bar.minimized,
    ...(count ? [h('span', { className: 'ed-badge' }, String(count))] : []),
    icon(ENLARGE),
  );
  const saveText = saving ? words.bar.saving : words.bar.save;
  panelSave.textContent = saveText;
  saveButton.replaceChildren(icon(saving ? SPINNER : DISK));
  saveButton.classList.toggle('is-saving', saving);
  saveButton.title = saveText;
  saveButton.setAttribute('aria-label', saveText);
  for (const element of [saveButton, panelSave]) element.disabled = saving || !count;
}

const MODES = [
  ['edit', words.bar.edit, PENCIL],
  ['comment', words.bar.comment, BUBBLE],
  ['use', words.bar.use, POINTER],
] as const;

function setMode(next: Mode) {
  mode = next;
  store.set(sessionStorage, MODE, next);
  document.documentElement.classList.toggle('site-editing', next === 'edit');
  document.documentElement.classList.toggle('site-commenting', next === 'comment');
  modes.replaceChildren(
    ...MODES.map(([value, text, paths]) =>
      h('button', { type: 'button', 'aria-pressed': String(value === next), onclick: () => setMode(value) }, icon(paths), text),
    ),
  );
  commenting.setOn(next === 'comment');
  updateBar();
}

/* ---------- Slide-over ---------- */

const panelSave = button(words.bar.save, save, 'ed-button ed-button--main');
const panel = h('div', { className: 'ed-panel', role: 'dialog', 'aria-modal': 'false', hidden: true });
let selected: Element | null = null;

function closePanel() {
  panel.hidden = true;
  root.classList.remove('has-panel', 'has-comments', 'is-writing');
  commenting.closed();
  selected?.classList.remove('is-selected');
  selected = null;
}

/** Puts the panel on the other side of what it is about, so that stays in view. */
function beside(source: Element) {
  const box = source.getBoundingClientRect();
  panel.classList.toggle('is-left', box.left + Math.min(box.width, 300) / 2 > innerWidth / 2);
}

/** `kind` is what the panel is for: comments are saved on their own, without the Save button. */
function openPanel(title: string, where: string, body: Child[], foot: Child[] = [], source: Element | null = null, kind: 'text' | 'comment' | 'comments' = 'text') {
  closePanel();
  panel.setAttribute('aria-label', title);
  panel.replaceChildren(
    h(
      'div',
      { className: 'ed-head' },
      h('div', {}, h('p', { className: 'ed-title' }, title), where && h('p', { className: 'ed-where' }, where)),
      button('×', closePanel, 'ed-close'),
    ),
    h('div', { className: 'ed-body' }, ...body),
    h('div', { className: 'ed-foot' }, ...foot, ...(kind === 'text' ? [button(words.panel.done, closePanel), panelSave] : [])),
  );
  panel.querySelector('.ed-close')!.setAttribute('aria-label', words.panel.close);
  panel.classList.remove('is-left');
  if (source) beside(source);
  panel.hidden = false;
  root.classList.add('has-panel');
  root.classList.toggle('has-comments', kind === 'comments');
  root.classList.toggle('is-writing', kind === 'comment');
  if (source) {
    selected = source;
    source.classList.add('is-selected');
    if (innerWidth < 700) scrollBy({ top: source.getBoundingClientRect().top - 110, behavior: 'smooth' });
  }
}

function editText(key: string, source: HTMLElement | null = null, later = false) {
  const raw = textOf(key);
  const problem = problemLine();
  const tags = pieces(raw);
  const { field, highlight } = createField({
    raw,
    original: texts[key],
    label: words.panel.text,
    highlightLabel: words.panel.recolour,
    valueText: (name) => valueText(key, name),
    noteText: (id) => preview(`note:${id}`, valueOf(`note:${id}`)),
    onChange: (value) => {
      change(key, value);
      undo.hidden = !(key in drafts);
    },
    onProblem: (found) => (problem.textContent = found ? problemText(found) : ''),
  });
  const undo = button(words.panel.undo, () => {
    change(key, savedValue(key));
    editText(key, source, later);
  }, 'ed-link');
  undo.hidden = !(key in drafts);
  openPanel(
    words.panel.text,
    nameOf(key),
    [
      field,
      problem,
      highlight,
      h('p', { className: 'ed-hint' }, later ? words.panel.later : words.panel.hint),
      tags.some((p) => p.type === 'open') && h('p', { className: 'ed-hint' }, words.panel.highlight),
      tags.some((p) => p.type === 'value' || p.type === 'note') && h('p', { className: 'ed-hint' }, words.panel.values),
      key.startsWith('common.') && h('p', { className: 'ed-hint' }, words.panel.shared),
    ],
    [undo],
    source,
  );
  field.focus({ preventScroll: true });
  getSelection()?.selectAllChildren(field);
  getSelection()?.collapseToEnd();
}

function editNote(id: string, source: HTMLElement | null = null) {
  const key = `note:${id}`;
  const { note } = notes[id];
  const now = valueOf(key);
  const undo = button(words.panel.undo, () => {
    change(key, savedValue(key));
    editNote(id, source);
  }, 'ed-link');
  undo.hidden = !(key in drafts);

  if (note === 'sample') {
    const confirm = button(words.sample.confirm, () => {
      change(key, true);
      openPanel(words.sample.title, nameOf(key), [h('p', { className: 'ed-done' }, words.sample.confirmed)], [
        button(words.panel.undo, () => (change(key, savedValue(key)), closePanel()), 'ed-link'),
      ]);
    }, 'ed-button ed-button--main');
    // the words next to the tag, so it is clear what is being confirmed
    const beside = source?.parentElement?.textContent?.replace(/\s+/g, ' ').trim();
    openPanel(words.sample.title, nameOf(key), [beside && h('blockquote', { className: 'ed-quote' }, beside), h('p', { className: 'ed-hint' }, words.sample.text), confirm], [], source);
    return;
  }

  const problem = problemLine();
  const input = h('textarea', {
    className: 'ed-field',
    rows: 3,
    value: typeof now === 'string' ? now : '',
    oninput: () => {
      const text = input.value.replace(/\s+/g, ' ');
      const found = text.trim() ? checkAnswer(text) : null;
      problem.textContent = found ? problemText(found) : '';
      if (!found) change(key, text.trim() || null);
      undo.hidden = !(key in drafts);
    },
  });
  openPanel(
    words.gap.title,
    note.replace(/^gap:?\s*/, '') || nameOf(key),
    now === true
      ? [h('p', { className: 'ed-done' }, words.gap.removed)]
      : [
          h('label', { className: 'ed-label' }, words.gap.label, input),
          problem,
          h('p', { className: 'ed-hint' }, words.gap.text),
          button(words.gap.remove, () => {
            change(key, true);
            editNote(id);
          }, 'ed-link'),
        ],
    [undo],
    source,
  );
  input.focus({ preventScroll: true });
}

function showOther() {
  const items = unreachable().filter(({ key }) => key in texts);
  const list = h('ul', { className: 'ed-list' });
  const render = (query = '') => {
    const found = items.filter(({ key }) => `${nameOf(key)} ${preview(key, valueOf(key))}`.toLowerCase().includes(query));
    list.replaceChildren(
      ...(found.length
        ? found.map(({ key, later }) =>
            h('li', {}, h('button', { type: 'button', onclick: () => editText(key, null, later) }, h('span', { className: 'ed-where' }, nameOf(key)), preview(key, valueOf(key)))),
          )
        : [h('li', { className: 'ed-hint' }, words.other.empty)]),
    );
  };
  render();
  openPanel(words.other.title, '', [
    h('p', { className: 'ed-hint' }, words.other.text),
    h('input', { type: 'search', className: 'ed-search', placeholder: words.other.search, 'aria-label': words.other.search, oninput: (e: Event) => render((e.target as HTMLInputElement).value.trim().toLowerCase()) }),
    list,
  ]);
}

function showChanges() {
  const entries = Object.entries(drafts);
  openPanel(words.changes.title, '', [
    entries.length
      ? h(
          'ul',
          { className: 'ed-list' },
          ...entries.map(([key, { to, conflict }]) =>
            h(
              'li',
              {},
              h('button', { type: 'button', onclick: () => (key.startsWith('note:') ? editNote(key.slice(5)) : editText(key)) }, h('span', { className: 'ed-where' }, nameOf(key)), preview(key, to)),
              ...(conflict
                ? [
                    h('p', { className: 'ed-problem' }, words.changes.conflict),
                    h('blockquote', { className: 'ed-quote' }, preview(key, savedValue(key))),
                    button(words.changes.mine, () => {
                      drafts[key] = { from: savedValue(key), to };
                      persist();
                      showChanges();
                    }, 'ed-link'),
                    button(words.changes.theirs, () => (change(key, savedValue(key)), showChanges()), 'ed-link'),
                  ]
                : [button(words.changes.undo, () => (change(key, savedValue(key)), showChanges()), 'ed-link')]),
            ),
          ),
        )
      : h('p', { className: 'ed-hint' }, words.changes.empty),
  ]);
}

/* ---------- Clicking text ---------- */

/** The text or note under the pointer, also when a link covers it. */
function targetAt(e: MouseEvent): HTMLElement | null {
  const selector = '[data-note], edit-text';
  const direct = (e.target as Element).closest<HTMLElement>(selector);
  if (direct) return direct;
  const stack = document.elementsFromPoint(e.clientX, e.clientY);
  const under = stack.find((el) => el.closest(selector));
  if (under) return under.closest<HTMLElement>(selector);
  // between two lines of the same text
  const near = stack.flatMap((el) => [...el.querySelectorAll<HTMLElement>(':scope > edit-text')]);
  return (
    near.find((el) => {
      const box = el.getBoundingClientRect();
      return e.clientX >= box.left && e.clientX <= box.right && e.clientY >= box.top && e.clientY <= box.bottom;
    }) ?? null
  );
}

document.addEventListener(
  'click',
  (e) => {
    if (mode === 'use' || root.contains(e.target as Node)) return;
    if (mode === 'comment') {
      e.preventDefault();
      e.stopImmediatePropagation();
      return commenting.click(e);
    }
    const target = targetAt(e);
    if (!target) {
      // a click just beside the text should not lead away from the page
      if ((e.target as Element).closest('a[href]')) {
        e.preventDefault();
        e.stopImmediatePropagation();
        showStatus(words.status.link);
      }
      return;
    }
    e.preventDefault();
    e.stopImmediatePropagation();
    if (target.dataset.note) editNote(target.dataset.note, target);
    else if (target.dataset.key! in texts) editText(target.dataset.key!, target);
  },
  true,
);
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !panel.hidden) closePanel();
});

/* ---------- Comments ---------- */

const commenting = createCommenting({
  root,
  request,
  problemText,
  openPanel,
  closePanel,
  beside,
  showStatus,
  textAt: targetAt,
  onCount: (count) => (commentsButton.textContent = fill(words.bar.comments, { count })),
});
commentsButton.textContent = fill(words.bar.comments, { count: '…' });

/* ---------- Passcode ---------- */

const opener = button(words.open, () => showPasscode(), 'ed-button ed-button--main ed-open');
const gate = h('dialog', { className: 'ed-gate' });

function start() {
  gate.close();
  opener.hidden = true;
  minimize(store.get(sessionStorage, MINIMIZED) === '1', false);
  const last = store.get(sessionStorage, MODE);
  setMode(last === 'use' || last === 'comment' ? last : 'edit');
  commenting.begin();
  const saved = store.get(sessionStorage, SAVED);
  if (saved) waitForBuild(saved);
  if (Object.values(drafts).some((d) => d.conflict)) showChanges();
}

function showPasscode(message = '') {
  const problem = problemLine();
  problem.textContent = message;
  const input = h('input', { type: 'password', className: 'ed-search', autocomplete: 'current-password', required: true });
  const proceed = () => [`${words.passcode.button} `, h('span', { 'aria-hidden': 'true' }, '→')];
  const submit = h('button', { type: 'submit', className: 'ed-button ed-button--main' }, ...proceed());
  const form = h(
    'form',
    {
      onsubmit: async (e: Event) => {
        e.preventDefault();
        submit.disabled = true;
        submit.textContent = words.passcode.checking;
        const error = await unlock(input.value.trim());
        submit.disabled = false;
        submit.replaceChildren(...proceed());
        if (error) problem.textContent = problemText(error);
        else start();
      },
    },
    h('p', { className: 'ed-title' }, words.passcode.title),
    h('label', { className: 'ed-label' }, words.passcode.label, input),
    problem,
    h('div', { className: 'ed-foot' }, button(words.passcode.cancel, () => gate.close(), 'ed-link'), submit),
  );
  gate.replaceChildren(form);
  if (!gate.open) gate.showModal();
}

document.head.append(h('style', {}, css));
root.append(status, bar, showButton, panel, gate, opener);
document.body.append(root);

// Visitors only see the "Edit this page" button. Somebody who already entered the
// passcode in this tab carries on editing.
const known = store.get(sessionStorage, PASSCODE);
if (known) {
  opener.hidden = true;
  unlock(known).then((error) => {
    if (!error) return start();
    if (error === 'passcode') store.set(sessionStorage, PASSCODE, null);
    opener.hidden = false;
  });
}
