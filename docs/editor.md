# The staging editor

Your client opens the staging site, presses "Edit this page", enters a passcode, clicks any
text and saves. Other visitors only see the button.
Each save is one commit on the `staging` branch. You publish by merging `staging` into `main`.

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

## Where things are

| Part | File |
|---|---|
| Netlify Function | `netlify/functions/editor.ts` |
| Rules for text, and saving | `src/editor/markup.ts`, `src/editor/save.ts`, `src/editor/github.ts`, `src/editor/api.ts` |
| Editor on the page | `src/editor/page.ts`, `src/editor/field.ts`, `src/editor/scan.ts` |
| Editor wording | `src/editor/words.json` |
| Tests | `npm test` |
