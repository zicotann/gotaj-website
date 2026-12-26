// Case studies. Each entry makes one row on /results and one page at /results/<slug>.
// All wording is in i18n/<language>/results.json under cases.<slug>.
// The "sample" and "gap" tags are in i18n/notes.json under results.cases.<slug>.
import type { Text } from '../i18n';

type Slug = keyof Text['results']['cases'];
export type Topic = Exclude<keyof Text['results']['list']['topics'], 'all'>;

export type Line = { lead: string; text: string; /** ids in i18n/notes.json */ notes?: string[] };

interface CaseData {
  slug: Slug;
  /** tab the case is listed under on /results */
  topic: Topic;
  /** e.g. 'Dec 2026'. Shows a "gap" tag until it is filled in */
  date?: string;
  /** keys of cases.<slug>.related.links in the JSON, in order */
  related: (keyof typeof relatedHrefs)[];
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
    related: ['greenFormers', 'dippedCoating', 'match', 'gloveTypes'],
  },
  {
    // Draft: only the card copy came from the wireframe. The rest is built from it.
    slug: 'coating-wear',
    topic: 'coating',
    related: ['dippedCoating', 'greenFormers', 'match'],
  },
  {
    // Draft: only the card copy came from the wireframe. The rest is built from it.
    slug: 'uneven-release',
    topic: 'release',
    related: ['match', 'gloveTypes', 'dippedCoating'],
  },
];

export const caseSlugs = cases.map((c) => c.slug);

/** The case studies with their wording in one language. */
export const getCases = (text: Text, path: (href: string) => string) =>
  cases.map(({ slug, topic, date, related }) => {
    const t = text.results.cases[slug];
    const points = (part: string, lines: Line[]) =>
      lines.map((line, i) => ({ ...line, notes: [`results.cases.${slug}.${part}${i + 1}`] }));
    const links: Partial<Record<string, { label: string; text: string }>> = t.related.links;
    return {
      ...t,
      slug,
      topic,
      date,
      href: path(`/results/${slug}`),
      finding: { ...t.finding, points: points('finding', t.finding.points) },
      change: { ...t.change, points: points('change', t.change.points) },
      related: { ...t.related, links: related.map((id) => ({ ...links[id]!, id, href: path(relatedHrefs[id]) })) },
    };
  });

export type Case = ReturnType<typeof getCases>[number];
