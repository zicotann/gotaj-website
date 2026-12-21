// Case studies. Each entry makes one row on /results and one page at /results/<slug>.
// `sample: true` shows the "sample" tag; `gap` shows what is still missing.

export type Line = { lead: string; text: string; sample?: boolean; gap?: string };
export type Fact = { text: string; sample?: boolean; gap?: string };

export type Case = {
  slug: string;
  title: string;
  /** tab the case is listed under on /results */
  topic: 'Cleaning' | 'Coating' | 'Release';
  /** e.g. 'Dec 2026'. Shows a "gap" tag until it is filled in */
  date?: string;
  /** what the card photo should show */
  photo: string;
  card: { problem: string; changed: string; result: string };
  intro: string;
  problem: { text: string; photo: string };
  finding: { title: string; text: string; points: Line[]; note: string; gap: string; photo: string };
  change: { title: string; text: string; points: Line[]; gap: string; photo: string };
  result: {
    title: string;
    text: string;
    before: { title: string; text: string; photo: string };
    after: { title: string; text: string; photo: string };
    measured: Fact;
    period: Fact;
    limits: Fact;
  };
  related: { title: string; text: string; links: { label: string; href: string; text: string; sample?: boolean }[] };
};

const green = { label: 'Green Formers', href: '/innovations#green-formers' };
const dipped = { label: 'Dipped coating', href: '/innovations#dipped-coating' };
const match = {
  label: 'Match the former you use now',
  href: '/formers#match',
  text: 'same shape and holder fit, checked before a sample is made.',
};

export const cases: Case[] = [
  {
    slug: 'residue-hard-to-see',
    title: 'Residue hard to see during cleaning',
    topic: 'Cleaning',
    photo: 'White former after cleaning, residue hard to see',
    card: {
      problem: 'After cleaning, residue could not be seen on white formers. Cleaning looked complete when it was not.',
      changed: 'Line switched to Green Formers to make residue easy to see.',
      result: 'Residue stood out on green during cleaning checks, so the crew could inspect the former.',
    },
    intro:
      'The crew cleaned each former and checked it by eye. On a white former, pale residue blended in, so the check passed even when residue was still there, and the next dip showed the marks.',
    problem: {
      text: 'The line could not verify that a former was clean, so defects showed up later in the dip.',
      photo: 'White former after cleaning, pale residue barely visible',
    },
    finding: {
      title: 'White on white gave no contrast',
      text: 'The check relied on eyes on a pale surface. Coating was even enough to read, but colour gave no contrast.',
      points: [
        { lead: 'Checked the former first', text: 'shape and holder fit matched, so this was not a fit problem.', sample: true },
        { lead: 'Checked the coating', text: 'even enough to read, but white on white hides residue.' },
        { lead: 'Checked the cleaning check', text: 'visual inspection with no contrast to work with.' },
      ],
      note: 'Photos and cleaning notes to be added.',
      gap: 'photos and cleaning notes',
      photo: 'Crew inspecting a white former after cleaning',
    },
    change: {
      title: 'Green Formers in the same shape and fit',
      text: 'We supplied Green Formers with dipped coating for an even surface. The line itself did not change.',
      points: [
        { lead: 'Sample made first', text: 'one Green Former made to the current former the line uses now.' },
        { lead: 'Sample approved on the line', text: 'shape and holder fit checked before mass production.' },
        { lead: 'Run followed approval', text: 'batch checked against the approved sample.', sample: true },
      ],
      gap: 'sample approval sheet and former photo',
      photo: 'Green former, same shape as the white former',
    },
    result: {
      title: 'Residue stood out on green',
      text: 'The crew could see missed spots and inspect the former. Green Formers make residue visible.',
      before: {
        title: 'Before, white former',
        text: 'Residue blended in. The check was hard to trust.',
        photo: 'White former after cleaning, residue hard to see',
      },
      after: {
        title: 'After, Green Former',
        text: 'Residue stood out on green. The crew could spot missed spots during cleaning.',
        photo: 'Green former after cleaning, residue visible',
      },
      measured: {
        text: 'After cleaning, the crew checked each former against a photo checklist and ticked whether residue was visible. Same check on white and green.',
        sample: true,
      },
      period: { text: 'Four weeks of checks on one line, over the normal cleaning routine.', sample: true },
      limits: {
        text: 'One line, one former type and one cleaning routine. It shows residue is easier to see during cleaning. It is not a guarantee for every line, and it does not promise fewer rejects or chemical savings.',
      },
    },
    related: {
      title: 'Green Formers and dipped coating',
      text: 'Start with Green Formers for cleaning checks, then the coating and the former match.',
      links: [
        { ...green, text: 'residue visible during cleaning. See why white hides residue and green shows it.' },
        { ...dipped, text: 'one even layer, so colour can be read across the former.' },
        match,
        { label: 'Industrial / PPE formers', href: '/formers#glove-types', text: 'one former type this line used.', sample: true },
      ],
    },
  },
  {
    // Draft: only the card copy came from the wireframe. The rest is built from it.
    slug: 'coating-wear',
    title: 'Coating wear on a running line',
    topic: 'Coating',
    photo: 'Former with worn coating, close-up',
    card: {
      problem: 'Coating wore unevenly, so gloves released unevenly late in the run.',
      changed: 'Moved to dipped coating built in one even layer.',
      result: 'Coating stayed more even across the former in checks on one line.',
    },
    intro:
      'Gloves released well early in the run and unevenly later on. The coating was wearing at different rates across the former, so one former no longer behaved the same all over.',
    problem: {
      text: 'The line could not keep release even through a full run, because the coating did not wear evenly.',
      photo: 'Former with worn coating, close-up',
    },
    finding: {
      title: 'The coating wore in patches',
      text: 'The change showed up late in the run, which pointed to wear on the coating and not to the former shape.',
      points: [
        { lead: 'Checked the former first', text: 'shape and holder fit matched, so this was not a fit problem.', sample: true },
        { lead: 'Checked the coating', text: 'compared across the former, not at one point. Wear was uneven.', sample: true },
        { lead: 'Checked the timing', text: 'uneven release appeared late in the run, not at the start.', sample: true },
      ],
      note: 'Photos and coating measurements to be added.',
      gap: 'photos and coating measurements',
      photo: 'Coating compared at several points on one former',
    },
    change: {
      title: 'Dipped coating in one even layer',
      text: 'We supplied the same former shape with a dipped coating, which leaves more material to wear through.',
      points: [
        { lead: 'Sample made first', text: 'one former with dipped coating, made to the former the line uses now.', sample: true },
        { lead: 'Sample approved on the line', text: 'shape, holder fit and coating checked before mass production.', sample: true },
        { lead: 'Run followed approval', text: 'batch checked against the approved sample.', sample: true },
      ],
      gap: 'sample approval sheet and former photo',
      photo: 'Former being dipped, showing coating evenness',
    },
    result: {
      title: 'Coating stayed more even',
      text: 'In checks on one line, the coating stayed more even across the former.',
      before: {
        title: 'Before, worn coating',
        text: 'Coating wore unevenly. Release changed late in the run.',
        photo: 'Former with uneven coating wear',
      },
      after: {
        title: 'After, dipped coating',
        text: 'Coating stayed more even across the former.',
        photo: 'Former with dipped coating after a run',
      },
      measured: { text: 'Coating compared across the former.', gap: 'method and measured figures' },
      period: { text: 'Checks on one line.', gap: 'dates and length of trial' },
      limits: {
        text: 'One line and one former type. It is not a guarantee for every line, and wear depends on your compound, cleaning and line speed.',
      },
    },
    related: {
      title: 'Dipped coating and former match',
      text: 'Start with the coating, then check the former against the one you use now.',
      links: [
        { ...dipped, text: 'one even layer with more material to wear through.' },
        { ...green, text: 'colour makes leftover residue easier to see during cleaning.' },
        match,
      ],
    },
  },
  {
    // Draft: only the card copy came from the wireframe. The rest is built from it.
    slug: 'uneven-release',
    title: 'Gloves releasing unevenly',
    topic: 'Release',
    photo: 'Glove releasing unevenly from former',
    card: {
      problem: 'Gloves did not release evenly, so the finish varied along the dip.',
      changed: 'Former matched to the holder and approved as a sample before mass production.',
      result: 'Finish looked more even in the sample trial on one line.',
    },
    intro:
      'Gloves came off the former unevenly and the finish varied along the dip. The former and its holder were checked together before any change was suggested.',
    problem: {
      text: 'The line could not get the same finish along the full length of the glove.',
      photo: 'Glove releasing unevenly from former',
    },
    finding: {
      title: 'The former did not match the holder',
      text: 'The finish varied along the dip, so we looked at how the former sat in its holder as well as its surface.',
      points: [
        { lead: 'Checked the former first', text: 'finish and shape compared with what the line should be running.', sample: true },
        { lead: 'Checked the holder fit', text: 'the former was not matched to the holder.', sample: true },
        { lead: 'Checked the dip', text: 'finish compared along the length of the glove.', sample: true },
      ],
      note: 'Photos and holder measurements to be added.',
      gap: 'photos and holder measurements',
      photo: 'Former seated in its holder on the line',
    },
    change: {
      title: 'A former matched to the holder',
      text: 'We modelled the former to the holder and had it approved as a sample before mass production.',
      points: [
        { lead: 'Sample made first', text: 'one former modelled to the holder on the line.', sample: true },
        { lead: 'Sample approved on the line', text: 'holder fit and finish checked before mass production.', sample: true },
        { lead: 'Run followed approval', text: 'batch checked against the approved sample.', sample: true },
      ],
      gap: 'sample approval sheet and former photo',
      photo: 'New former fitted to the holder',
    },
    result: {
      title: 'Finish looked more even',
      text: 'In the sample trial on one line, the finish looked more even along the glove.',
      before: {
        title: 'Before, unmatched former',
        text: 'Gloves released unevenly. Finish varied along the dip.',
        photo: 'Glove with uneven finish',
      },
      after: {
        title: 'After, matched former',
        text: 'Finish looked more even in the sample trial.',
        photo: 'Glove with even finish from the matched former',
      },
      measured: { text: 'Finish compared by eye in the sample trial.', gap: 'method and approved photos' },
      period: { text: 'One sample trial on one line.', gap: 'dates and length of trial' },
      limits: {
        text: 'One line, one former type and a sample trial, not a full production run. It is not a guarantee for every line.',
      },
    },
    related: {
      title: 'Former match and finish',
      text: 'Start with the former you use now, then the coating.',
      links: [
        match,
        { label: 'Glove types', href: '/formers#glove-types', text: 'see the finishes made for each glove.' },
        { ...dipped, text: 'one even layer across the former.' },
      ],
    },
  },
];
