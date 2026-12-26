# Text in JSON, ready for more languages

**Why:** the site will be multilingual. Languages are not chosen yet, so English
must become a clean base that later languages can copy.

## Goals
- Every visible string, page title, description, alt text, screen-reader label and
  script message lives in JSON.
- English looks, reads and is addressed exactly as before.
- A new language = copy `src/i18n/en`, translate it, add it to `src/i18n/config.ts`.

## Non-goals (depend on the languages chosen)
Language switcher, extra fonts, right-to-left layouts, translations.

## Approaches
- **One file per page plus shared files (picked):** easy to find and hand to a translator.
- One file per language: simple to load, too long to review.
- One file per component: about 35 fragments with little context.

No translation library: Astro plus one small helper is enough.

## Design
- `src/i18n/en/{common,home,formers,innovations,results,about,contact}.json`
- `src/i18n/notes.json`: "sample" and "gap: ..." notes. Temporary, never translated.
- Keys describe meaning, not wording. Highlights stay inside the sentence as tags
  (`Request <accent>a quote.</accent>`), counts have `one` / `other` forms, values
  are `{placeholders}`.
- Links, ids, image paths, coordinates and contact details stay in code.
- English stays at `/`; others get a prefix (`/ms/about`), generated from the one
  list of languages. Missing text falls back to English.
- The basket and the results filter use fixed ids instead of English words.

## Checks
Text, attributes and links of every built page match the build from before the change;
search for leftover hardcoded text; trial second language; basket, filter and form
tested in a browser.
