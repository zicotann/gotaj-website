# Comments in the staging editor

**Why:** the client should be able to point at anything on the page and say what they want
changed, at any time. The developer works through that list on the page.

## What the client does
1. Switches the editor bar to "Comment". A dashed outline follows the pointer.
2. Clicks an element. The outline turns solid and a panel names what was selected.
   "Select larger area" moves outwards: photo, card, section.
3. Picks Add, Remove, Change (preselected) or Other, writes a comment and posts it.
   It saves straight away, separately from text edits. A comment icon appears on the element.

## What the developer does
Presses "View comments (4)" in the bar, in any mode, or clicks a comment icon. A tinted side drawer
lists the comments, with a tab for all pages and one for each page that has any. It starts on
the current page. "All pages" gives each page its own background. Choosing a comment scrolls
to the element and highlights it, opening its page if needed. Comments can be marked done,
reopened and deleted. Each has a number (C12) that is never used again.

## Non-goals
Replies, names, email alerts, screenshots, attachments, live updates between two people.

## Approaches
- **`comments.json` on the staging branch (picked):** nothing new to set up, and removable
  at any time. Commits say `[skip netlify]`, so they do not rebuild staging.
- Netlify Blobs: private and no commits, but a second place for data.
- A hosted tool such as Pastel: ready-made, but separate from the editor.

For the viewer: a **side drawer (picked)** keeps the element in view. A modal covers it, and
a separate page means switching back and forth.

## How
- `/api/comments` uses the editor's passcode and GitHub token. It applies one action (add,
  done, remove) to the newest file and tries again if staging moved, so nothing is lost
  when two people save at once. The server gives out the numbers.
- An element is remembered by its place in the page and by what is in it: its text keys,
  photo or wording. Text keys survive rewording. If neither finds it, the comment stays in
  the list, marked as not found.

## Known limits
- The repository is public, so comments are too, and deleted ones stay in the Git history.
- Windows that cover the page, such as a former's size sheet, cannot be commented on
  while open. Comment on the card that opens them.
- Do not squash-merge `staging` into `main`: `[skip netlify]` could end up in the message
  and stop the live site from deploying.
