// Country-level markers from the company profile, not customer addresses.
import type { Text } from '../i18n';

type NetworkText = Text['about']['network'];

export interface NetworkNode {
  country: keyof NetworkText['countries'];
  lat: number;
  lon: number;
}

export const HUB = { id: 'malaysia', lat: 3.1, lon: 101.7 };

export const PARTNERS: NetworkNode[] = [
  { country: 'algeria', lat: 28, lon: 2 },
  { country: 'brazil', lat: -10, lon: -53 },
  { country: 'egypt', lat: 27, lon: 30 },
  { country: 'guatemala', lat: 15.5, lon: -90.4 },
  { country: 'india', lat: 22, lon: 79 },
  { country: 'iran', lat: 32, lon: 54 },
  { country: 'mexico', lat: 23, lon: -102 },
  { country: 'saudi-arabia', lat: 24, lon: 45 },
  { country: 'uganda', lat: 1.3, lon: 32 },
  { country: 'ukraine', lat: 49, lon: 31 },
  { country: 'united-states', lat: 39, lon: -98 },
  { country: 'uzbekistan', lat: 41, lon: 64 },
  { country: 'vietnam', lat: 16, lon: 108 },
];
