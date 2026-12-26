// Turns the client's edits into changed i18n files. No network code here, so it can be tested alone.
import { answerFor, find, type Answer } from '../i18n/lookup.ts';
import { checkAnswer, checkText } from './markup.ts';

export const TEXT_FILES = ['about', 'common', 'contact', 'formers', 'home', 'innovations', 'results'];
export const NOTES = 'src/i18n/notes.json';
export const ANSWERS = 'src/i18n/answers.json';
export const BASE = 'en';
export const textPath = (language: string, file: string) => `src/i18n/${language}/${file}.json`;

type Json = Record<string, any>;
/** Parsed files by path. A file another language does not have yet is missing. */
export type Files = Record<string, Json | undefined>;

/** `key` is an i18n key, or "note:<id>". `from` is what the client saw before editing. */
export type Change = { key: string; from: Answer; to: Answer };

/** The text of one key, with the base language filling in what is not translated. */
function currentText(files: Files, language: string, key: string): string | null {
  const [file, ...rest] = key.split('.');
  if (!TEXT_FILES.includes(file) || !rest.length) return null;
  const base = find(files[textPath(BASE, file)], rest.join('.'));
  if (typeof base !== 'string') return null;
  const own = find(files[textPath(language, file)], rest.join('.'));
  return typeof own === 'string' && own ? own : base;
}

const noteId = (key: string) => (key.startsWith('note:') ? key.slice(5) : null);

/** Everything the editor needs to show, by key. */
export function readAll(files: Files, language: string) {
  const texts: Record<string, string> = {};
  const notes: Record<string, { note: string; answer: Answer }> = {};
  const walk = (node: unknown, key: string, visit: (key: string, value: string) => void) => {
    if (typeof node === 'string') visit(key, node);
    else if (node && typeof node === 'object') for (const [k, v] of Object.entries(node)) walk(v, key ? `${key}.${k}` : k, visit);
  };
  for (const file of TEXT_FILES)
    walk(files[textPath(BASE, file)], file, (key) => (texts[key] = currentText(files, language, key)!));
  walk(files[NOTES], '', (id, note) => (notes[id] = { note, answer: answerFor(files[ANSWERS] ?? {}, id, language) }));
  return { texts, notes };
}

export type Result =
  | { ok: true; changed: Record<string, string>; count: number }
  | { ok: false; conflicts: { key: string; current: Answer }[]; invalid: { key: string; problem: string }[] };

export function applyChanges(original: Files, language: string, changes: Change[]): Result {
  const files = structuredClone(original);
  const conflicts: { key: string; current: Answer }[] = [];
  const invalid: { key: string; problem: string }[] = [];
  const touched = new Set<string>();
  let count = 0;

  for (const { key, from, to } of changes) {
    const id = noteId(key);
    if (id !== null) {
      if (typeof find(files[NOTES], id) !== 'string') {
        invalid.push({ key, problem: 'unknown' });
        continue;
      }
      const problem = to === true || to === null ? null : checkAnswer(to);
      if (problem) {
        invalid.push({ key, problem });
        continue;
      }
      const answers = (files[ANSWERS] ??= {});
      const current = answerFor(answers, id, language);
      if (current === to) continue;
      if (current !== from) {
        conflicts.push({ key, current });
        continue;
      }
      if (to === null) delete answers[id];
      else if (to === true) answers[id] = true;
      else answers[id] = { ...(typeof answers[id] === 'object' ? answers[id] : {}), [language]: to.trim() };
      touched.add(ANSWERS);
      count += 1;
      continue;
    }

    const current = currentText(files, language, key);
    const problem = current === null ? 'unknown' : checkText(current, to);
    if (problem) {
      invalid.push({ key, problem });
      continue;
    }
    if (current === to) continue;
    if (current !== from) {
      conflicts.push({ key, current });
      continue;
    }
    const [file, ...rest] = key.split('.');
    const path = textPath(language, file);
    let node = (files[path] ??= {});
    for (const part of rest.slice(0, -1)) {
      if (!Object.hasOwn(node, part)) node[part] = {};
      node = node[part];
    }
    node[rest[rest.length - 1]] = to;
    touched.add(path);
    count += 1;
  }

  if (conflicts.length || invalid.length) return { ok: false, conflicts, invalid };
  const changed = Object.fromEntries([...touched].map((path) => [path, `${JSON.stringify(files[path], null, 2)}\n`]));
  return { ok: true, changed, count };
}
