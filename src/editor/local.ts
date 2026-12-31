// Local editing (`npm run editor`): saves to the i18n files and comments.json on this computer.
// Nothing is committed and GitHub is not used.
import { readFile, writeFile } from 'node:fs/promises';
import { handle, handleComments, type Repo } from './api.ts';

export const LOCAL_PASSCODE = 'local';

const files: Repo = {
  head: async () => 'local',
  read: async (_commit, paths) =>
    Object.fromEntries(
      await Promise.all(paths.map(async (path) => [path, await readFile(path, 'utf8').then(JSON.parse, () => undefined)])),
    ),
  commit: async (_parent, changed) => {
    await Promise.all(Object.entries(changed).map(([path, content]) => writeFile(path, content)));
    return 'local';
  },
};

type Handler = (request: import('node:http').IncomingMessage, response: import('node:http').ServerResponse) => Promise<void>;

/** Request handlers for the dev server */
const local = (answerWith: typeof handle): Handler => async (request, response) => {
  const chunks: Uint8Array[] = [];
  for await (const chunk of request) chunks.push(chunk);
  const answer = await answerWith(
    new Request(new URL(`/${request.url?.replace(/^\/(?=\?|$)/, '') ?? ''}`, 'http://localhost'), {
      method: request.method,
      headers: { 'x-editor-passcode': String(request.headers['x-editor-passcode'] ?? '') },
      body: request.method === 'POST' ? Buffer.concat(chunks) : undefined,
    }),
    LOCAL_PASSCODE,
    files,
  );
  response.writeHead(answer.status, Object.fromEntries(answer.headers));
  response.end(await answer.text());
};

export const localEditor = local(handle);
export const localComments = local(handleComments);
