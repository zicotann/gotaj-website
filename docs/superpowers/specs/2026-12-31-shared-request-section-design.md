# Shared request section: design

**Why:** Home, Innovations, Results and About each end by asking for a request, in different
layouts with overlapping text. One section with one action is quicker to read and maintain.

**Goals**
- One component (`RequestCta.astro`) on Home, Innovations, Results, every case study and About.
- An open, full-width section on the page background (a terracotta card was tried and dropped): text on the left,
  image card on the right, stacked at 900px and below. Site fonts and colours.
- One heading, one sentence, one "Request a quote" button to `/rfq`. Below a line: Matthew's photo and
  a "Chat with Matthew" button that opens the existing chat.
- Only the heading and sentence differ, as `cta` in each page's i18n file.

**Not included:** the Contact form, the quote page, the "Need something other than glove formers?" banner.

**Constraints**
- Keep `id="request"`: links on Home and Innovations point to it.
- All text stays in the i18n files, so the staging editor can edit it.

**Approaches**
1. One shared section everywhere (chosen). Home loses its short form; the quote page asks the same questions.
2. Keep the Home form and only match the colours. Rejected: still two sections to maintain.

**Builder's calls**
- One photo everywhere: `public/images/request-formers.webp`, a stand-in made from the existing former cutout.
  Replace the file (4:3) when the final photo arrives.