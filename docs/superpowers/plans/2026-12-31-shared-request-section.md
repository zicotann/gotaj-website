# Shared request section: plan

**Spec:** `docs/superpowers/specs/2026-12-31-shared-request-section-design.md`

- [x] Add `cta: { title, text }` to home, innovations, results and about; add `common.request.question`.
- [x] Create `src/components/RequestCta.astro` with props `{ text: { title: string; text: string } }`.
- [x] Use it on the five page templates. Delete `Sample`, `Trial` and `ProblemCta` with their text,
      their `Motion.astro` entries and the Contact form code that read choices from the Home form.
- [x] `npm test` and `npm run build` pass; each built page has one `id="request"`.
- [x] In the browser: desktop and phone layout, the quote link and the chat button.
