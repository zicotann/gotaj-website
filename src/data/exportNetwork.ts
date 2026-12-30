// Export network shown on the globe: Malaysia as the hub with the overseas
// dipping-plant markets it supplies. Coordinates are approximate city centres.
// The list and the labels show countries only. Names, figures and quotes are in i18n/<language>/about.json under network, by id.
// They are samples until confirmed; the section says so.
import type { Text } from '../i18n';

type NetworkText = Text['about']['network'];

export interface NetworkNode {
  id: keyof NetworkText['markets'];
  country: keyof NetworkText['countries'];
  lat: number;
  lon: number;
}

export const HUB = { id: 'malaysia', lat: 3.1, lon: 101.7 };

export const PARTNERS: NetworkNode[] = [
  { id: 'us-ohio', country: 'us', lat: 39.1, lon: -84.5 },
  { id: 'us-texas', country: 'us', lat: 29.8, lon: -95.4 },
  { id: 'mexico', country: 'mexico', lat: 19.4, lon: -99.1 },
  { id: 'brazil', country: 'brazil', lat: -23.5, lon: -46.6 },
  { id: 'ukraine', country: 'ukraine', lat: 50.45, lon: 30.52 },
  { id: 'turkiye', country: 'turkiye', lat: 41.0, lon: 28.98 },
  { id: 'poland', country: 'poland', lat: 52.23, lon: 21.0 },
  { id: 'algeria', country: 'algeria', lat: 36.75, lon: 3.06 },
  { id: 'ethiopia', country: 'ethiopia', lat: 9.03, lon: 38.74 },
  { id: 'iraq', country: 'iraq', lat: 33.31, lon: 44.36 },
  { id: 'pakistan', country: 'pakistan', lat: 24.86, lon: 67.0 },
  { id: 'kazakhstan', country: 'kazakhstan', lat: 51.16, lon: 71.43 },
  { id: 'thailand', country: 'thailand', lat: 13.76, lon: 100.5 },
  { id: 'vietnam', country: 'vietnam', lat: 21.03, lon: 105.85 },
];
