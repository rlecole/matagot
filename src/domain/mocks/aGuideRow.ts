import type { GuideRow } from '../food';

export const aGuideRow = (lb: number, grams: Record<string, number>): GuideRow => ({ lb, grams });
