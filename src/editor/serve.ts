// What the Netlify Functions share: nothing works without the passcode and the token.
import { reply, type Repo } from './api.ts';
import { github } from './github.ts';

const MIN_PASSCODE = 12;

export const serve = (handle: (request: Request, passcode: string, repo: Repo) => Promise<Response>) => async (request: Request) => {
  const { EDITOR_PASSCODE: passcode, EDITOR_GITHUB_TOKEN: token } = process.env;
  // the live site has neither value, so there is nothing to find there
  if (!passcode || !token) return reply(404, { error: 'off' });
  if (passcode.length < MIN_PASSCODE) return reply(500, { error: 'setup' });
  return handle(request, passcode, github(token));
};
