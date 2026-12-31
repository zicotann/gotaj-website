// Answers the editor's requests. Used by the Netlify Functions and by local editing.
// /api/editor
//   GET  ?lang=en            the newest text
//   POST { lang, changes }   saves them as one commit
// /api/comments
//   GET                      all comments
//   POST { action, ... }     adds, marks or deletes one, and answers with all comments
import { createHash, timingSafeEqual } from 'node:crypto';
import { applyAction, COMMENTS, type CommentFile } from './comments.ts';
import { ANSWERS, applyChanges, BASE, NOTES, readAll, TEXT_FILES, textPath, type Change, type Files } from './save.ts';

/** Where the i18n files are kept */
export interface Repo {
  head: () => Promise<string>;
  read: (commit: string, paths: string[]) => Promise<Files>;
  /** Throws an error with status 422 if somebody else committed after `parent`. */
  commit: (parent: string, changed: Record<string, string>, message: string) => Promise<string>;
}

const MAX_CHANGES = 300;
const MAX_BODY = 500_000;
const WRONG_PASSCODE_DELAY = 1000;

export const reply = (status: number, body: unknown) =>
  Response.json(body, { status, headers: { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } });

const same = (a: string, b: string) => {
  const hash = (text: string) => createHash('sha256').update(text).digest();
  return timingSafeEqual(hash(a), hash(b));
};

const isChange = (c: any): c is Change =>
  c && typeof c.key === 'string' && [c.from, c.to].every((v) => v === true || v === null || typeof v === 'string');

async function checkPasscode(request: Request, passcode: string) {
  if (same(request.headers.get('x-editor-passcode') ?? '', passcode)) return null;
  await new Promise((done) => setTimeout(done, WRONG_PASSCODE_DELAY));
  return reply(401, { error: 'passcode' });
}

/** Somebody else committed at the same moment: worth starting again from their version. */
const moved = (error: unknown, attempt: number) => (error as { status?: number }).status === 422 && attempt < 2;

export async function handle(request: Request, passcode: string, repo: Repo): Promise<Response> {
  const refused = await checkPasscode(request, passcode);
  if (refused) return refused;

  const load = async (language: string) => {
    const commit = await repo.head();
    const languages = [...new Set([BASE, language])];
    const paths = [NOTES, ANSWERS, ...languages.flatMap((l) => TEXT_FILES.map((file) => textPath(l, file)))];
    return { commit, files: await repo.read(commit, paths) };
  };
  const validLanguage = (value: unknown): value is string => typeof value === 'string' && /^[a-z]{2}(-[A-Za-z]{2,4})?$/.test(value);

  try {
    if (request.method === 'GET') {
      const language = new URL(request.url).searchParams.get('lang');
      if (!validLanguage(language)) return reply(400, { error: 'request' });
      const { commit, files } = await load(language);
      return reply(200, { commit, ...readAll(files, language) });
    }

    if (request.method !== 'POST') return reply(405, { error: 'request' });
    const raw = await request.text();
    if (raw.length > MAX_BODY) return reply(413, { error: 'request' });
    let body: any;
    try {
      body = JSON.parse(raw);
    } catch {
      return reply(400, { error: 'request' });
    }
    const changes = body?.changes;
    if (!validLanguage(body?.lang) || !Array.isArray(changes) || !changes.length || changes.length > MAX_CHANGES || !changes.every(isChange))
      return reply(400, { error: 'request' });

    // if somebody else commits at the same moment, start again from their version
    for (let attempt = 0; ; attempt += 1) {
      const { commit, files } = await load(body.lang);
      const result = applyChanges(files, body.lang, changes);
      if (!result.ok) return reply(result.invalid.length ? 422 : 409, { error: result.invalid.length ? 'invalid' : 'conflict', ...result });
      if (!result.count) return reply(200, { commit, count: 0 });
      const message = `content: ${result.count} text ${result.count === 1 ? 'change' : 'changes'} from the staging editor\n\n${changes.map((c) => `- ${c.key}`).join('\n')}`;
      try {
        return reply(200, { commit: await repo.commit(commit, result.changed, message), count: result.count });
      } catch (error) {
        if (!moved(error, attempt)) throw error;
      }
    }
  } catch (error) {
    console.error(error);
    return reply(502, { error: 'github' });
  }
}

export async function handleComments(request: Request, passcode: string, repo: Repo): Promise<Response> {
  const refused = await checkPasscode(request, passcode);
  if (refused) return refused;

  const load = async () => {
    const commit = await repo.head();
    return { commit, file: (await repo.read(commit, [COMMENTS]))[COMMENTS] as CommentFile | undefined };
  };

  try {
    if (request.method === 'GET') return reply(200, { comments: (await load()).file?.comments ?? [] });
    if (request.method !== 'POST') return reply(405, { error: 'request' });
    const raw = await request.text();
    if (raw.length > MAX_BODY) return reply(413, { error: 'request' });
    let action: unknown;
    try {
      action = JSON.parse(raw);
    } catch {
      return reply(400, { error: 'request' });
    }

    for (let attempt = 0; ; attempt += 1) {
      const { commit, file } = await load();
      const result = applyAction(file, action, new Date().toISOString());
      if (!result) return reply(400, { error: 'request' });
      const answer = () => reply(200, { comments: result.file.comments });
      if (!result.message) return answer();
      try {
        // comments are not part of the site, so there is nothing to rebuild
        await repo.commit(commit, { [COMMENTS]: `${JSON.stringify(result.file, null, 2)}\n` }, `comments: ${result.message} [skip netlify]`);
        return answer();
      } catch (error) {
        if (!moved(error, attempt)) throw error;
      }
    }
  } catch (error) {
    console.error(error);
    return reply(502, { error: 'github' });
  }
}
