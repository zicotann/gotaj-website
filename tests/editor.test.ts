import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { beforeEach, test } from 'node:test';
import handler from '../netlify/functions/editor.ts';
import { mark, parse, plain } from '../src/editor/marks.ts';
import { checkAnswer, checkText, missingStyles } from '../src/editor/markup.ts';
import { ANSWERS, applyChanges, NOTES, readAll, TEXT_FILES, textPath, type Files } from '../src/editor/save.ts';

const paths = [NOTES, ANSWERS, ...TEXT_FILES.map((f) => textPath('en', f))];
const load = (): Files => ({ ...Object.fromEntries(paths.map((p) => [p, JSON.parse(readFileSync(p, 'utf8'))])), [ANSWERS]: {} });
const TITLE = 'about.glance.title'; // "Who we <accent>are.</accent>"

test('every text on the site passes its own rules', () => {
  for (const [key, text] of Object.entries(readAll(load(), 'en').texts)) assert.equal(checkText(text, text), null, key);
});

test('the files keep their layout when saved, so a commit only shows the edited lines', () => {
  for (const p of paths) assert.equal(readFileSync(p, 'utf8'), `${JSON.stringify(JSON.parse(readFileSync(p, 'utf8')), null, 2)}\n`, p);
});

test('markers survive nesting', () => {
  const text = mark('a.b', `x ${mark('=count', 3)} y`);
  assert.deepEqual(parse(text), [{ key: 'a.b', parts: ['x ', { key: '=count', parts: ['3'] }, ' y'] }]);
  assert.equal(plain(parse(text)), 'x 3 y');
});

test('text rules', () => {
  const before = 'Who we <accent>are.</accent>';
  const ok = ['Who we are', 'What we <accent>do & make.</accent>', '<accent>Us</accent>, in short'];
  for (const text of ok) assert.equal(checkText(before, text), null, text);
  const bad: [unknown, string][] = [
    ['', 'empty'], ['  ', 'empty'], [null, 'empty'], [true, 'empty'], ['a'.repeat(2001), 'long'],
    ['Who <accent></accent>', 'structure'], ['</accent>Who<accent>', 'structure'],
    ['<accent>a</accent><accent>b</accent>', 'structure'], ['Who <accent>are</accent><br/>', 'structure'],
    ['<accent onclick="x">are</accent>', 'structure'], ['<accent>are</accent><script>x</script>', 'structure'],
    ['a < b <accent>c</accent>', 'characters'], ['a\nb <accent>c</accent>', 'characters'],
    [`${mark('x', 'y')}<accent>c</accent>`, 'characters'],
  ];
  for (const [text, problem] of bad) assert.equal(checkText(before, text), problem, String(text));
  assert.equal(checkText('a<br/>b', 'a b'), null);
  assert.equal(checkText('<link>a</link> b', 'a b'), 'structure');
  assert.deepEqual(missingStyles(before, 'Who we are'), ['accent']);
  assert.deepEqual(missingStyles(before, before), []);
  assert.equal(checkText('{count} items', '{total} items'), 'structure');
  assert.equal(checkAnswer('Within 2 days'), null);
  assert.equal(checkAnswer('<b>x</b>'), 'characters');
});

test('changes text, answers a gap, confirms a sample', () => {
  const result = applyChanges(load(), 'en', [
    { key: TITLE, from: 'Who we <accent>are.</accent>', to: 'Who <accent>we are.</accent>' },
    { key: 'note:contact.replyTime', from: null, to: 'Within 2 days ' },
    { key: 'note:about.forming', from: null, to: true },
  ]);
  assert.ok(result.ok);
  assert.equal(result.count, 3);
  assert.equal(JSON.parse(result.changed[textPath('en', 'about')]).glance.title, 'Who <accent>we are.</accent>');
  assert.deepEqual(JSON.parse(result.changed[ANSWERS]), { 'contact.replyTime': { en: 'Within 2 days' }, 'about.forming': true });
});

test('refuses a text somebody else changed, and unknown or unsafe keys', () => {
  const conflict = applyChanges(load(), 'en', [{ key: TITLE, from: 'Old <accent>x</accent>', to: 'New <accent>x</accent>' }]);
  assert.ok(!conflict.ok);
  assert.deepEqual(conflict.conflicts, [{ key: TITLE, current: 'Who we <accent>are.</accent>' }]);
  for (const key of ['about.nope', 'about', 'package.name', 'about.__proto__.x', 'about.constructor.name', '../x.y', 'note:nope', 'note:__proto__']) {
    const result = applyChanges(load(), 'en', [{ key, from: 'a', to: 'b' }]);
    assert.ok(!result.ok && result.invalid[0].problem === 'unknown', key);
  }
});

test('another language stores its own text and falls back to English', () => {
  const files = load();
  assert.equal(readAll(files, 'ms').texts[TITLE], 'Who we <accent>are.</accent>');
  const result = applyChanges(files, 'ms', [{ key: TITLE, from: 'Who we <accent>are.</accent>', to: 'Siapa <accent>kami.</accent>' }]);
  assert.ok(result.ok);
  assert.deepEqual(JSON.parse(result.changed[textPath('ms', 'about')]), { glance: { title: 'Siapa <accent>kami.</accent>' } });
});

// ---------- the function, against a stand-in for GitHub ----------

const PASSCODE = 'correct horse battery';
let calls: { method: string; path: string; body: any }[];
let refuse: number;

beforeEach(() => {
  process.env.EDITOR_PASSCODE = PASSCODE;
  process.env.EDITOR_GITHUB_TOKEN = 'test-token';
  calls = [];
  refuse = 0;
  globalThis.fetch = (async (url: string, init: any) => {
    const path = String(url).replace('https://api.github.com/repos/zicotann/gotaj-website/', '');
    const method = init.method;
    calls.push({ method, path, body: init.body && JSON.parse(init.body) });
    if (method === 'PATCH') return refuse-- > 0 ? new Response('{}', { status: 422 }) : Response.json({});
    if (path.startsWith('git/ref/')) return Response.json({ object: { sha: 'head1' } });
    if (path.startsWith('contents/')) {
      const file = path.slice(9).split('?')[0];
      return paths.includes(file) ? Response.json(load()[file]) : new Response('', { status: 404 });
    }
    if (path === 'git/commits/head1') return Response.json({ tree: { sha: 'tree1' } });
    if (path === 'git/trees') return Response.json({ sha: 'tree2' });
    return Response.json({ sha: 'commit2' });
  }) as typeof fetch;
});

const ask = (init: RequestInit & { passcode?: string } = {}, query = '?lang=en') =>
  handler(new Request(`https://x.test/api/editor${query}`, { ...init, headers: { 'x-editor-passcode': init.passcode ?? PASSCODE } }));
const post = (body: unknown) => ask({ method: 'POST', body: JSON.stringify(body) }, '');
const edit = { key: TITLE, from: 'Who we <accent>are.</accent>', to: 'Who <accent>we are.</accent>' };

test('needs the passcode, and does nothing without one', async () => {
  assert.equal((await ask({ passcode: 'wrong' })).status, 401);
  assert.equal(calls.length, 0);
  process.env.EDITOR_PASSCODE = 'short';
  assert.equal((await ask({ passcode: 'short' })).status, 500);
  delete process.env.EDITOR_PASSCODE;
  assert.equal((await ask({ passcode: '' })).status, 404);
});

test('reads the text', async () => {
  const body = await (await ask()).json();
  assert.equal(body.commit, 'head1');
  assert.equal(body.texts[TITLE], edit.from);
  assert.deepEqual(body.notes['contact.replyTime'], { note: 'gap: confirm reply time', answer: null });
});

test('saves one commit, only to staging and never by force', async () => {
  const response = await post({ lang: 'en', changes: [edit] });
  assert.deepEqual([response.status, await response.json()], [200, { commit: 'commit2', count: 1 }]);
  const writes = calls.filter((c) => c.method !== 'GET');
  assert.deepEqual(writes.map((c) => c.path), ['git/trees', 'git/commits', 'git/refs/heads/staging']);
  assert.deepEqual(writes[0].body.tree.map((t: any) => t.path), [textPath('en', 'about')]);
  assert.deepEqual(writes[1].body.parents, ['head1']);
  assert.equal(writes[2].body.force, false);
});

test('tries again when staging moved, and gives up cleanly', async () => {
  refuse = 1;
  assert.equal((await post({ lang: 'en', changes: [edit] })).status, 200);
  refuse = 9;
  assert.equal((await post({ lang: 'en', changes: [edit] })).status, 502);
});

test('bad requests write nothing', async () => {
  const bodies = [{}, { lang: '../en', changes: [edit] }, { lang: 'en', changes: [] }, { lang: 'en', changes: [{ key: 1 }] }];
  for (const body of bodies) assert.equal((await post(body)).status, 400);
  assert.equal((await post({ lang: 'en', changes: [{ ...edit, to: '<script>x</script>' }] })).status, 422);
  assert.equal((await post({ lang: 'en', changes: [{ ...edit, from: 'old' }] })).status, 409);
  assert.ok(calls.every((c) => c.method === 'GET'));
});
