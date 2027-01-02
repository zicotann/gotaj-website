import type { useI18n } from '../i18n';

export type FormerId = keyof ReturnType<typeof useI18n>['text']['formers']['range']['items'];

/** Photo of each former, a file in /public/images. */
export const formerImages: Record<FormerId, string> = {
  examination: 'former-examination.webp',
  surgical: 'former-surgical.webp',
  electrical: 'former-electrical.webp',
  household: 'former-household.webp',
  pvc: 'former-pvc.webp',
  industrial: 'former-industrial.webp',
  rubberShoes: 'former-rubber-shoes.webp',
  cattleHoof: 'former-cattle-hoof.webp',
  miniHand: 'former-mini-hand.webp',
};
