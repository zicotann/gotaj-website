// Reads and commits the i18n files on the staging branch through the GitHub API.
import type { Files } from './save.ts';

const REPO = 'zicotann/gotaj-website';
// Fixed on purpose: the editor can never write to the live branch.
const BRANCH = 'staging';

export class GitHubError extends Error {
  status: number;
  constructor(status: number, what: string) {
    super(`GitHub answered ${status} to ${what}`);
    this.status = status;
  }
}

export function github(token: string) {
  const call = async (path: string, init: { method?: string; body?: unknown; raw?: boolean } = {}) => {
    const response = await fetch(`https://api.github.com/repos/${REPO}/${path}`, {
      method: init.method ?? 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: init.raw ? 'application/vnd.github.raw+json' : 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
        'User-Agent': 'site-editor',
      },
      body: init.body ? JSON.stringify(init.body) : undefined,
    });
    if (!response.ok) throw new GitHubError(response.status, `${init.method ?? 'GET'} ${path.split('?')[0]}`);
    return response;
  };

  return {
    /** Newest commit on staging */
    head: async (): Promise<string> => (await (await call(`git/ref/heads/${BRANCH}`)).json()).object.sha,

    read: async (commit: string, paths: string[]): Promise<Files> =>
      Object.fromEntries(
        await Promise.all(
          paths.map(async (path) => {
            try {
              return [path, await (await call(`contents/${path}?ref=${commit}`, { raw: true })).json()];
            } catch (error) {
              if (error instanceof GitHubError && error.status === 404) return [path, undefined];
              throw error;
            }
          }),
        ),
      ),

    /** Adds one commit on top of `parent`. Fails with 422 if staging has moved on since. */
    commit: async (parent: string, changed: Record<string, string>, message: string): Promise<string> => {
      const { tree } = await (await call(`git/commits/${parent}`)).json();
      const entries = Object.entries(changed).map(([path, content]) => ({ path, content, mode: '100644', type: 'blob' }));
      const next = await (await call('git/trees', { method: 'POST', body: { base_tree: tree.sha, tree: entries } })).json();
      const made = await (await call('git/commits', { method: 'POST', body: { message, tree: next.sha, parents: [parent] } })).json();
      await call(`git/refs/heads/${BRANCH}`, { method: 'PATCH', body: { sha: made.sha, force: false } });
      return made.sha;
    },
  };
}
