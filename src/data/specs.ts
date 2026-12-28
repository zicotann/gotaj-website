// Sizes from Gotaj's spec sheets (PDF), copied value for value. Measurements are in mm.
// The labels are in formers.json, under range.specs.

export type Zone = 'H' | 'P' | 'W' | 'B' | 'L1' | 'L2' | 'L3' | 'L4' | 'L5' | 'C1' | 'C2' | 'C3' | 'C4' | 'C5';

export type SpecSheet = {
  /** model name, when one covers every size */
  model?: string;
  height: number;
  /** where the beading is measured, in mm from the fingertip */
  beadingFromTip: number;
  /** the sheet says finger circumference is measured at the middle of the finger */
  midFinger?: boolean;
  sizes: string[];
  rows: Record<Zone, number[]>;
  /** model name of each size, when they differ */
  models?: string[];
};

export const bodyZones: Zone[] = ['H', 'P', 'W', 'B'];
export const lengthZones: Zone[] = ['L1', 'L2', 'L3', 'L4', 'L5'];
export const circumferenceZones: Zone[] = ['C1', 'C2', 'C3', 'C4', 'C5'];

/** The same on all three sheets. */
export const tolerance = (zone: Zone) => (zone === 'H' ? '+/- 1.5%' : '+/- 3');

export type SpecId = 'examination' | 'surgical';

type Spec = {
  /** Gotaj's own spec sheet, for visitors to download */
  pdf: string;
  drawings: { src: string; width: number; height: number }[];
  sheets: SpecSheet[];
};

export const specs: Record<SpecId, Spec> = {
  examination: {
    pdf: '/spec-sheets/gotaj-examination-formers-400mm.pdf',
    drawings: [{ src: '/images/spec-examination.webp', width: 750, height: 1185 }],
    sheets: [
      {
        height: 400,
        beadingFromTip: 270,
        midFinger: true,
        sizes: ['XS', 'S', 'M', 'L', 'XL', 'XL2'],
        rows: {
          H: [400, 400, 400, 400, 400, 400],
          P: [157, 178, 200, 222, 244, 257],
          W: [151, 166, 180, 195, 207, 228],
          B: [176, 192, 202, 207, 216.5, 227],
          L1: [49, 53, 55, 58, 64, 69],
          L2: [64, 67, 72, 73, 76, 85],
          L3: [76, 79, 83, 84, 91, 94],
          L4: [67, 71, 75, 75, 79, 85],
          L5: [47, 54, 56, 59, 61, 63],
          C1: [57, 60, 68, 74, 84, 85],
          C2: [51, 55, 61, 67, 74, 81],
          C3: [54, 59, 64, 71, 79.5, 86],
          C4: [51, 54, 59, 65, 71.5, 80],
          C5: [44, 47, 52, 58, 62.5, 72],
        },
        models: ['TG40/XS', 'GM40/S', 'GM40/M', 'HL40/L', 'SG40/XL', 'TG40/XL2'],
      },
    ],
  },
  surgical: {
    // both surgical sheets in one file
    pdf: '/spec-sheets/gotaj-surgical-formers-400mm-412mm.pdf',
    drawings: [
      { src: '/images/spec-surgical-side.webp', width: 425, height: 1030 },
      { src: '/images/spec-surgical-front.webp', width: 425, height: 1030 },
    ],
    sheets: [
      {
        model: 'TG',
        height: 400,
        beadingFromTip: 300,
        sizes: ['5.5', '6', '6.5', '7', '7.5', '8', '8.5', '9'],
        rows: {
          H: [400, 400, 400, 400, 400, 400, 400, 400],
          P: [158, 162, 178, 189, 202, 217, 230, 243],
          W: [124, 135, 146, 161, 170, 183, 188, 198],
          B: [166, 181, 187, 197, 209, 210, 218, 229],
          L1: [41, 45, 49, 51, 54, 56, 58, 62],
          L2: [62, 63, 65, 66, 72, 74, 75, 78],
          L3: [68, 68, 74, 75, 83, 84, 85, 89],
          L4: [61, 63, 67, 68, 73, 74, 77, 78],
          L5: [48, 50, 51, 51, 57, 59, 60, 63],
          C1: [49, 52, 59, 62, 65, 70, 73, 75],
          C2: [47, 50, 55, 58, 61, 65, 69, 72],
          C3: [50, 53, 58, 62, 65, 69, 73, 75],
          C4: [48, 50, 53, 58, 61, 65, 69, 72],
          C5: [42, 43, 47, 51, 52, 60, 60, 62],
        },
      },
      {
        model: 'SC',
        height: 412,
        beadingFromTip: 300,
        sizes: ['5.5', '6', '6.5', '7', '7.5', '8', '8.5', '9', '9.5'],
        rows: {
          H: [412, 412, 412, 412, 412, 412, 412, 412, 412],
          P: [158, 162, 178, 189, 202, 217, 230, 243, 255],
          W: [124, 135, 146, 161, 170, 183, 188, 198, 210],
          B: [166, 181, 187, 197, 209, 210, 218, 229, 246],
          L1: [41, 45, 49, 51, 54, 56, 58, 62, 68],
          L2: [62, 63, 65, 66, 72, 74, 75, 78, 85],
          L3: [68, 68, 74, 75, 83, 84, 85, 89, 96],
          L4: [61, 63, 67, 68, 73, 74, 77, 78, 86],
          L5: [48, 50, 51, 51, 57, 59, 60, 63, 69],
          C1: [49, 52, 59, 62, 65, 70, 73, 75, 83],
          C2: [47, 50, 55, 58, 61, 65, 69, 72, 75],
          C3: [50, 53, 58, 62, 65, 69, 73, 75, 78],
          C4: [48, 50, 53, 58, 61, 65, 69, 72, 76],
          C5: [42, 43, 47, 51, 52, 60, 60, 62, 66],
        },
      },
    ],
  },
};
