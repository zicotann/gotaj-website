// Case studies. Each entry makes one row on /results and one page at /results/<slug>.
// All wording is in i18n/<language>/results.json under cases.<slug>.
// `sample: true` shows the "sample" tag; `gap` is the id of a note in i18n/notes.json
// that says what is still missing.
import type { Text } from '../i18n';

type Slug = keyof Text['results']['cases'];
export type Topic = Exclude<keyof Text['results']['list']['topics'], 'all'>;

export type Line = { lead: string; text: string; sample?: boolean; gap?: string };
type Status = { sample?: boolean; gap?: string };

interface CaseData {
  slug: Slug;
  /** tab the case is listed under on /results */
  topic: Topic;
  /** e.g. 'Dec 2026'. Shows a "gap" tag until it is filled in */
  date?: string;
  /** `points` has one entry per point in the JSON: is it still a sample? */
  finding: { gap: string; points: boolean[] };
  change: { gap: string; points: boolean[] };
  measured: Status;
  period: Status;
  /** keys of cases.<slug>.related.links in the JSON, in order */
  related: { id: keyof typeof relatedHrefs; sample?: boolean }[];
}

const relatedHrefs = {
  greenFormers: '/innovations#green-formers',
  dippedCoating: '/innovations#dipped-coating',
  match: '/formers#match',
  gloveTypes: '/formers#glove-types',
};

const cases: CaseData[] = [
  {
    slug: 'residue-hard-to-see',
    topic: 'cleaning',
    finding: { gap: 'results.cleaningNotes', points: [true, false, false] },
    change: { gap: 'results.approvalSheet', points: [false, false, true] },
    measured: { sample: true },
    period: { sample: true },
    related: [{ id: 'greenFormers' }, { id: 'dippedCoating' }, { id: 'match' }, { id: 'gloveTypes', sample: true }],
  },
  {
    // Draft: only the card copy came from the wireframe. The rest is built from it.
    slug: 'coating-wear',
    topic: 'coating',
    finding: { gap: 'results.coatingMeasurements', points: [true, true, true] },
    change: { gap: 'results.approvalSheet', points: [true, true, true] },
    measured: { gap: 'results.measuredFigures' },
    period: { gap: 'results.trialDates' },
    related: [{ id: 'dippedCoating' }, { id: 'greenFormers' }, { id: 'match' }],
  },
  {
    // Draft: only the card copy came from the wireframe. The rest is built from it.
    slug: 'uneven-release',
    topic: 'release',
    finding: { gap: 'results.holderMeasurements', points: [true, true, true] },
    change: { gap: 'results.approvalSheet', points: [true, true, true] },
    measured: { gap: 'results.approvedPhotos' },
    period: { gap: 'results.trialDates' },
    related: [{ id: 'match' }, { id: 'gloveTypes' }, { id: 'dippedCoating' }],
  },
];

export const caseSlugs = cases.map((c) => c.slug);

/** The case studies with their wording in one language. */
export const getCases = (text: Text, path: (href: string) => string) =>
  cases.map(({ slug, topic, date, finding, change, measured, period, related }) => {
    const t = text.results.cases[slug];
    const points = (lines: Line[], samples: boolean[]) => lines.map((line, i) => ({ ...line, sample: samples[i] }));
    const links: Partial<Record<string, { label: string; text: string }>> = t.related.links;
    return {
      ...t,
      slug,
      topic,
      date,
      href: path(`/results/${slug}`),
      finding: { ...t.finding, gap: finding.gap, points: points(t.finding.points, finding.points) },
      change: { ...t.change, gap: change.gap, points: points(t.change.points, change.points) },
      result: {
        ...t.result,
        measured: { text: t.result.measured, ...measured } as Status & { text: string },
        period: { text: t.result.period, ...period } as Status & { text: string },
        limits: { text: t.result.limits } as Status & { text: string },
      },
      related: {
        ...t.related,
        links: related.map(({ id, sample }) => ({ ...links[id]!, href: path(relatedHrefs[id]), sample })),
      },
    };
  });

export type Case = ReturnType<typeof getCases>[number];
