// Export network shown on the globe: Malaysia as the hub with the overseas
// dipping-plant markets it supplies. Coordinates are approximate city centres.
// Markets, figures and quotes are samples until confirmed; the section says so.

export interface NetworkMetric {
  value: string;
  label: string;
}

export interface NetworkTestimonial {
  quote: string;
  author: string;
}

export interface NetworkNode {
  id: string;
  name: string;
  region: string;
  lat: number;
  lon: number;
  /** Short summary shown in the side list. */
  focus: string;
  /** What was actually supplied to this market. */
  delivered: string;
  /** Headline numbered metric for the market. */
  metric: NetworkMetric;
  /** Only some markets have a quote on file. */
  testimonial?: NetworkTestimonial;
}

export interface HubNode {
  id: string;
  name: string;
  city: string;
  lat: number;
  lon: number;
}

export const HUB: HubNode = {
  id: 'malaysia',
  name: 'Malaysia',
  city: 'Klang / Kapar, Selangor',
  lat: 3.1,
  lon: 101.7,
};

export const PARTNERS: NetworkNode[] = [
  {
    id: 'us-ohio',
    name: 'United States',
    region: 'Ohio',
    lat: 39.1,
    lon: -84.5,
    focus: 'Medical glove dipping lines',
    delivered: 'Birkin-pattern porcelain formers, Class 3 tolerance',
    metric: { value: '1.4M', label: 'formers shipped / year' },
    testimonial: {
      quote: 'Colour-coded formers cut our visual inspection downtime by a third.',
      author: 'Line Manager, Ohio dipping plant',
    },
  },
  {
    id: 'us-texas',
    name: 'United States',
    region: 'Texas',
    lat: 29.8,
    lon: -95.4,
    focus: 'Examination glove production',
    delivered: 'Latex and nitrile former sets',
    metric: { value: '26', label: 'dipping lines supplied' },
  },
  {
    id: 'mexico',
    name: 'Mexico',
    region: 'Mexico City',
    lat: 19.4,
    lon: -99.1,
    focus: 'Industrial dipping plants',
    delivered: 'Green coloured formers for residue checks',
    metric: { value: '18%', label: 'shorter cleaning cycles' },
    testimonial: {
      quote: 'Spotting residue on the green formers is night and day versus white.',
      author: 'Plant Engineer, Monterrey',
    },
  },
  {
    id: 'brazil',
    name: 'Brazil',
    region: 'São Paulo',
    lat: -23.5,
    lon: -46.6,
    focus: 'Surgical glove manufacturing',
    delivered: 'High-gloss surgical glove formers',
    metric: { value: '9 yrs', label: 'continuous supply' },
  },
  {
    id: 'ukraine',
    name: 'Ukraine',
    region: 'Kyiv',
    lat: 50.45,
    lon: 30.52,
    focus: 'Formers & ceramic moulds',
    delivered: 'Industrial casting moulds and former sets',
    metric: { value: '310', label: 'mould cavities in service' },
    testimonial: {
      quote: 'Batch-to-batch tolerance consistency is what kept us with Gotaj.',
      author: 'Procurement Lead, Kyiv',
    },
  },
  {
    id: 'turkiye',
    name: 'Türkiye',
    region: 'Istanbul',
    lat: 41.0,
    lon: 28.98,
    focus: 'Nitrile line formers',
    delivered: 'Nitrile line former sets',
    metric: { value: '640K', label: 'units delivered FY24' },
  },
  {
    id: 'poland',
    name: 'Poland',
    region: 'Warsaw',
    lat: 52.23,
    lon: 21.0,
    focus: 'Coloured former trials',
    delivered: 'Green coloured former trial sets',
    metric: { value: '2 wks', label: 'trial to line approval' },
  },
  {
    id: 'algeria',
    name: 'Algeria',
    region: 'Algiers',
    lat: 36.75,
    lon: 3.06,
    focus: 'Latex dipping formers',
    delivered: 'Latex dipping formers',
    metric: { value: '45', label: 'kiln-firing batches / year' },
  },
  {
    id: 'ethiopia',
    name: 'Ethiopia',
    region: 'Addis Ababa',
    lat: 9.03,
    lon: 38.74,
    focus: 'Ceramic formers & moulds',
    delivered: 'Vitrified ceramic formers and moulds',
    metric: { value: '1,280°C', label: 'vitrification spec' },
    testimonial: {
      quote: 'Zero pigment migration after two years in service.',
      author: 'Technical Director, Addis Ababa',
    },
  },
  {
    id: 'iraq',
    name: 'Iraq',
    region: 'Baghdad',
    lat: 33.31,
    lon: 44.36,
    focus: 'Glove line consumables',
    delivered: 'Glove line consumables and spares',
    metric: { value: '12', label: 'line refits completed' },
  },
  {
    id: 'pakistan',
    name: 'Pakistan',
    region: 'Karachi',
    lat: 24.86,
    lon: 67.0,
    focus: 'Surgical glove formers',
    delivered: 'Surgical glove formers',
    metric: { value: '98.7%', label: 'first-pass yield' },
    testimonial: {
      quote: 'The formers hold tolerance through the whole acid bath cycle.',
      author: 'Operations Head, Karachi',
    },
  },
  {
    id: 'kazakhstan',
    name: 'Kazakhstan',
    region: 'Astana',
    lat: 51.16,
    lon: 71.43,
    focus: 'Industrial casting moulds',
    delivered: 'Industrial casting moulds',
    metric: { value: '24', label: 'presses tooled' },
  },
  {
    id: 'thailand',
    name: 'Thailand',
    region: 'Bangkok',
    lat: 13.76,
    lon: 100.5,
    focus: 'Regional dipping hub',
    delivered: 'Mixed SKU former replenishment',
    metric: { value: '5 days', label: 'avg. regional dispatch' },
  },
  {
    id: 'vietnam',
    name: 'Vietnam',
    region: 'Hanoi',
    lat: 21.03,
    lon: 105.85,
    focus: 'Glove former supply',
    delivered: 'Glove former supply programme',
    metric: { value: '3', label: 'plants on contract' },
  },
];
