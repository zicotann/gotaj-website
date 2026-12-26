// Saves what the client edits on staging, as commits on the staging branch. See docs/editor.md.
// Every request needs the passcode in the x-editor-passcode header.
import { handle, reply } from '../../src/editor/api.ts';
import { github } from '../../src/editor/github.ts';

const MIN_PASSCODE = 12;

export default async (request: Request) => {
  const { EDITOR_PASSCODE: passcode, EDITOR_GITHUB_TOKEN: token } = process.env;
  // the live site has neither value, so there is nothing to find there
  if (!passcode || !token) return reply(404, { error: 'off' });
  if (passcode.length < MIN_PASSCODE) return reply(500, { error: 'setup' });
  return handle(request, passcode, github(token));
};

export const config = {
  path: '/api/editor',
  rateLimit: { windowLimit: 30, windowSize: 60, aggregateBy: ['ip', 'domain'] },
};
