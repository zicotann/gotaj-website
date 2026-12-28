# Innovations page: real proof from the deck and the live site

**Why:** buyers, many reading English as a second language, need to see the proof. The page
had empty photo boxes and a dummy "Future innovations" section.

**Sources:** `Green Coloured Formers.pptm` and gotajceramics.com/innovations.

## What the page shows

1. **Green Formers:** green and white formers from the same client line (stills from the deck
   clip), the clip itself, longer cleaning cycles, and three related case studies.
2. **Dipped Coating:** microscope photo of each coating with its figures, why it matters, what to check.
3. **Crackle texture:** full former, close-up, grip benefit.
4. **FIR Former:** offered now, for gel, latex and nitrile slip, with the video from the live site.

## Decisions

- The patterned former is called "Crackle texture" across the site, including the About page.
- No "only manufacturer" claims. The wording is "we dip, where others typically spray".
- FIR results are not claimed: there is no test data yet, so a gap note marks it.
- The layout, side menu and styling stay as they are.

## Approaches considered

- **Extend the current panels (chosen):** keeps the design, links and editor working.
- A page per innovation: more room, but too little content for each today.
- Copy the live page's text as it is: quick, but keeps the claims above and long paragraphs.

## Build

- Media goes in `public/images/innovations` and `public/videos`; clips have no sound track.
- Wording in `src/i18n/en/innovations.json`, footer links in `common.json` and `Footer.astro`.
- Check: `npm test`, `npm run build` with and without the editor, desktop and phone.
