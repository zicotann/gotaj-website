import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import handler from '../netlify/functions/comments.ts';
import { applyAction, COMMENTS, type Comment } from '../src/editor/comments.ts';

const NOW = '2026-12-31T08:00:00.000Z';
const anchor = { path: 'main > section:nth-of-type(1) > img:nth-of-type(1)', tag: 'img', print: 'src:/a.webp', nth: 0 };
const input = { page: '/contact/', name: 'Photo', where: 'Sales team', category: 'change', text: 'Use the newer photo', anchor };
const add = (extra = {}) => ({ action: 'add', comment: { ...input, ...extra } });

test('adds, marks done, reopens and deletes', () => {
  const first = applyAction(undefined, add({ text: ' Use the newer photo ' }), NOW)!;
  assert.deepEqual(first.file, { next: 2, comments: [{ id: 1, ...input, done: false, created: NOW }] });
  const done = applyAction(first.file, { action: 'done', id: 1, done: true }, NOW)!;
  assert.equal(done.file.comments[0].done, true);
  assert.equal(applyAction(done.file, { action: 'done', id: 1, done: false }, NOW)!.file.comments[0].done, false);
  assert.deepEqual(applyAction(done.file, { action: 'delete', id: 1 }, NOW)!.file, { next: 2, comments: [] });
  assert.equal(first.file.comments[0].done, false, 'the original is left alone');
});

test('a number is never used twice, also after deleting', () => {
  const one = applyAction(undefined, add(), NOW)!.file;
  const none = applyAction(one, { action: 'delete', id: 1 }, NOW)!.file;
  assert.equal(applyAction(none, add(), NOW)!.file.comments[0].id, 2);
});

test('nothing to commit when somebody else already did it', () => {
  const file = applyAction(undefined, add(), NOW)!.file;
  assert.equal(applyAction(file, { action: 'done', id: 1, done: false }, NOW)!.message, null);
  assert.equal(applyAction(file, { action: 'delete', id: 9 }, NOW)!.message, null);
  assert.equal(applyAction(file, { action: 'done', id: 9, done: true }, NOW)!.message, null);
});

test('refuses what is not a comment', () => {
  const bad = [
    null, {}, { action: 'x' }, { action: 'delete', id: '1' }, { action: 'done', id: 1 }, { action: 'add' },
    add({ text: '  ' }), add({ text: 'a'.repeat(2001) }), add({ category: 'delete' }), add({ name: '' }), add({ where: 1 }),
    add({ page: 'https://x.test/' }), add({ page: '//x.test/' }), add({ page: 'javascript:alert(1)' }), add({ page: '/a\\b' }),
    add({ anchor: null }), add({ anchor: { ...anchor, nth: -1 } }), add({ anchor: { ...anchor, path: '' } }),
  ];
  for (const action of bad) assert.equal(applyAction(undefined, action, NOW), null, JSON.stringify(action)?.slice(0, 90));
});

test('keeps only the known fields, and line breaks', () => {
  const { file } = applyAction(undefined, add({ text: 'a\r\nb', extra: 1, id: 7, anchor: { ...anchor, more: 1 } }), NOW)!;
  assert.deepEqual(file.comments[0], { id: 1, ...input, text: 'a\nb', done: false, created: NOW });
});

// ---------- the function, against a stand-in for GitHub ----------

const PASSCODE = 'correct horse battery';
let calls: { method: string; path: string; body: any }[];
let refuse: number;
let stored: { next: number; comments: Comment[] } | undefined;

beforeEach(() => {
  process.env.EDITOR_PASSCODE = PASSCODE;
  process.env.EDITOR_GITHUB_TOKEN = 'test-token';
  calls = [];
  refuse = 0;
  stored = undefined;
  globalThis.fetch = (async (url: string, init: any) => {
    const path = String(url).replace('https://api.github.com/repos/zicotann/gotaj-website/', '');
    calls.push({ method: init.method, path, body: init.body && JSON.parse(init.body) });
    if (init.method === 'PATCH') {
      if (refuse-- <= 0) return Response.json({});
      // somebody else's comment came first
      stored = applyAction(stored, add({ text: 'Theirs' }), NOW)!.file;
      return new Response('{}', { status: 422 });
    }
    if (path.startsWith('git/ref/')) return Response.json({ object: { sha: 'head1' } });
    if (path.startsWith(`contents/${COMMENTS}`)) return stored ? Response.json(stored) : new Response('', { status: 404 });
    if (path === 'git/commits/head1') return Response.json({ tree: { sha: 'tree1' } });
    return Response.json({ sha: 'new' });
  }) as typeof fetch;
});

const ask = (body?: unknown, passcode = PASSCODE) =>
  handler(
    new Request('https://x.test/api/comments', {
      method: body === undefined ? 'GET' : 'POST',
      body: body === undefined ? undefined : JSON.stringify(body),
      headers: { 'x-editor-passcode': passcode },
    }),
  );
const writes = () => calls.filter((c) => c.method !== 'GET');

test('needs the passcode', async () => {
  assert.equal((await ask(undefined, 'wrong')).status, 401);
  assert.equal(calls.length, 0);
  delete process.env.EDITOR_GITHUB_TOKEN;
  assert.equal((await ask()).status, 404);
});

test('an empty list before the first comment', async () => {
  assert.deepEqual(await (await ask()).json(), { comments: [] });
});

test('saves one small commit to staging that does not rebuild the site', async () => {
  const body = await (await ask(add())).json();
  assert.equal(body.comments[0].id, 1);
  assert.deepEqual(writes().map((c) => c.path), ['git/trees', 'git/commits', 'git/refs/heads/staging']);
  assert.deepEqual(writes()[0].body.tree.map((t: any) => t.path), [COMMENTS]);
  assert.match(writes()[1].body.message, /\[skip netlify\]/);
  assert.equal(writes()[2].body.force, false);
});

test('two people commenting at once keeps both', async () => {
  refuse = 1;
  const { comments } = await (await ask(add())).json();
  assert.deepEqual(comments.map((c: Comment) => [c.id, c.text]), [[1, 'Theirs'], [2, input.text]]);
});

test('bad or needless requests write nothing', async () => {
  assert.equal((await ask({ action: 'x' })).status, 400);
  assert.equal((await ask({ action: 'delete', id: 5 })).status, 200);
  assert.equal(writes().length, 0);
});
