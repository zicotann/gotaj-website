# Click-to-edit on staging

**Why:** the client should be able to correct their own wording and fill in missing
facts without going through a developer, and without a paid content system.

## What the client does
1. Opens the unlisted staging link, presses "Edit this page" and enters a passcode.
2. Clicks any text and edits it in a slide-over. The page updates as they type.
3. Clicks a `gap` and types the answer, or a `sample` tag and presses Confirmed.
4. Presses Save.

## Behind it
- One Netlify Function checks the passcode and commits to `staging` only.
- Netlify rebuilds staging. A developer merges `staging` into `main` to go live.

## Goals
- Highlights, links and line breaks inside a sentence cannot be broken.
- Text that is not visible (page titles, image descriptions, form messages) is in
  an "Other text on this page" list.
- Unsaved edits survive a refresh. A text somebody else changed is never overwritten
  without asking.
- The live build is unchanged: no editor code, no markers.

## Non-goals
Images, adding or removing sections, publishing, user accounts.

## Approaches
- **Small own editor on the page (picked):** true click-to-edit, nothing to subscribe to.
- Ready-made CMS (Decap and similar): forms and logins, not editing on the page.
- Paid visual editors: close to this, but a monthly cost and a second home for the text.

## How
- `SITE_EDITOR=1` at build time wraps every i18n string in invisible markers that say
  which key it is. A script on staging turns them into clickable text on load.
- `src/i18n/notes.json` lists every note under its own id. What the client answers goes in
  `src/i18n/answers.json`: `true` for confirmed, or the answer by language.
- The function accepts only keys that already exist, and only if tags and {placeholders}
  are intact. Each change says what the text was before; if that no longer matches, the
  save is refused and the client chooses which version to keep.
- One save is one commit. It never force-pushes.

## Known limits
- Staging is unlisted, not private: password protection needs Netlify Pro.
- The repository is public, so drafts can be read on GitHub.
- A GitHub token cannot be limited to one branch, so protect `main` on GitHub.

## Checks
Live build identical to before; unit tests for the save rules; full edit, save, conflict
and gap flow in a browser against a stand-in for GitHub.
