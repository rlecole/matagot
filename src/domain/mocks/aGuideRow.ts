import type { GuideRow } from '@/domain/food/food';

export const aGuideRow = (lb: number, grams: Record<string, number>): GuideRow => ({ lb, grams });
