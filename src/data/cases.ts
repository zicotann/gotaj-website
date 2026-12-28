// Case studies. Each entry makes one row on /results and one page at /results/<slug>.
// All wording is in i18n/<language>/results.json under cases.<slug>.
// The "gap" tags are in i18n/notes.json under results.cases.<slug>.
import type { Text } from '../i18n';

type Slug = keyof Text['results']['cases'];
export type Topic = Exclude<keyof Text['results']['list']['topics'], 'all'>;

/** Wording of one case. Cases without a confirmed solution leave out `change` and `result`. */
interface CaseText {
  title: string;
  summary: string;
  /** describes the picture in `image` */
  photo?: string;
  problem: { text: string };
  finding: { title: string; text: string };
  change?: { title: string; text: string };
  result?: { title: string; text: string };
}

interface CaseData {
  slug: Slug;
  /** tab the case is listed under on /results */
  topic: Topic;
  /** file in public/images/cases */
  image?: string;
  /** e.g. 'Dec 2026'. Shows a "gap" tag until it is filled in */
  date?: string;
}

const cases: CaseData[] = [
  { slug: 'diluted-cleaning-agent', topic: 'residue', image: 'diluted-cleaning-agent.webp' },
  { slug: 'worn-cleaning-brushes', topic: 'residue', image: 'worn-cleaning-brushes.webp' },
  { slug: 'chemical-dosage-by-size', topic: 'residue', image: 'chemical-dosage-by-size.webp' },
  { slug: 'anti-stick-agent-residue', topic: 'residue', image: 'anti-stick-agent-residue.webp' },
  { slug: 'longer-cleaning-agent-life', topic: 'savings' },
  { slug: 'locally-mixed-chemicals', topic: 'savings' },
];

export const caseSlugs = cases.map((c) => c.slug);

/** The case studies with their wording in one language. */
export const getCases = (text: Text, path: (href: string) => string) =>
  cases.map(({ slug, topic, image, date }) => {
    const wording: CaseText = text.results.cases[slug];
    return { ...wording, slug, topic, date, image: image && `/images/cases/${image}`, href: path(`/results/${slug}`) };
  });

export type Case = ReturnType<typeof getCases>[number];
