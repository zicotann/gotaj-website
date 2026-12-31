# The staging editor

Your client opens the staging site, presses "Edit this page", enters a passcode, clicks any
text and saves. Other visitors only see the button.
Each save is one commit on the `staging` branch. You publish by merging `staging` into `main`.

They can also switch to "Comment", click anything on the page and say what should change.

## Set it up once

1. **Branch:** create `staging` from `main` once this code is on `main`, and push it.
2. **Netlify:** connect the repository with `main` as the production branch. In the branch
   deploy settings, add `staging`. The build settings are already in `netlify.toml`.
3. **GitHub token:** create a fine-grained personal access token for this repository only,
   with one permission: Contents, read and write. Note when it expires.
4. **Netlify environment variables:** add both with a value for the branch `staging` only,
   and mark them as secret:
   - `EDITOR_PASSCODE`: at least 12 characters. Four random words work well.
   - `EDITOR_GITHUB_TOKEN`: the token from step 3.
5. **Protect `main` on GitHub:** add a rule that requires a pull request, with no bypass.
   A token cannot be limited to one branch, so this is the second lock on the live site.
6. **Deploy `staging` again**, so it picks up the variables. Open the staging address
   (it looks like `https://staging--your-site.netlify.app`), save a small change and check
   that the commit arrives.

The repository is public. In Netlify, keep deploys from forks set to need approval.

## Publish

Merge `staging` into `main` with a pull request. Check the text changes in the diff first.
Each merge is one production deploy, which uses Netlify credits.

After changing code on `main`, merge `main` into `staging` as well, so both stay close.

## Comments

- "View comments (4)" in the editor bar opens the list, with a tab for all pages and one for each
  page that has comments. Choose a comment to see its element. Mark it done, reopen it or
  delete it there.
- Every comment has its own number, such as C12, which is never used again.
- They are kept in `comments.json` on `staging`. Each comment, status change and deletion is
  one commit with `[skip netlify]` in its message, so staging is not rebuilt for it.
- The repository is public, so comments are too. Deleting one removes it from the file, but
  not from the Git history.
- Anyone with the passcode can mark comments done and delete them.
- The live site never reads the file. To start over, delete it from `staging`; the
  numbers then start again at C1.
- Merge `staging` into `main` with a merge commit, not a squash. A squash can copy
  `[skip netlify]` into its message, and then the live site is not deployed.
- Windows that cover the page, such as a former's size sheet, cannot be commented on while
  open. Comment on the card that opens them.

## Good to know

- Staging is unlisted, not private. The passcode protects editing, not viewing.
- To stop access, change `EDITOR_PASSCODE` and deploy `staging` again.
- Not editable here: photos, the email address and phone number (`src/data/site.ts`), and
  the coating figures 14, 19 and 63 (`src/components/Innovations.astro`), and the former sizes
  from the spec sheets (`src/data/specs.ts`).
- Answers to gaps and confirmed samples are in `src/i18n/answers.json`. Remove an entry to
  bring the tag back. To get rid of a tag for good, delete it from `src/i18n/notes.json`.
- Try it on your computer with `npm run editor`, then open http://localhost:4400. The passcode
  is `local`. Saving changes the JSON files in this folder; nothing is committed.
  Comments made there go into the local `comments.json`, so remove test comments before you commit.

## Where things are

| Part | File |
|---|---|
| Netlify Functions | `netlify/functions/editor.ts`, `netlify/functions/comments.ts` |
| Rules for text, and saving | `src/editor/markup.ts`, `src/editor/save.ts`, `src/editor/github.ts`, `src/editor/api.ts` |
| Editor on the page | `src/editor/page.ts`, `src/editor/field.ts`, `src/editor/scan.ts` |
| Comments | `src/editor/commenting.ts` (on the page), `src/editor/anchor.ts` (finding the element), `src/editor/comments.ts` (rules) |
| Editor wording | `src/editor/words.json` |
| Tests | `npm test` |
