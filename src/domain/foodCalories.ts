import { QUARTERS_PER_CAN } from './canAmount';
import type { Food } from './food';

export const GRAMS_PER_KG = 1000;

// Unrounded.
export const caloriesOf = (grams: number, food: Food): number => (grams * food.calorieFigure) / GRAMS_PER_KG;

// Unrounded: a Wet food's grams are its quarter-Cans x its Can size / 4.
export const caloriesOfCans = (quarterCans: number, wetFood: Extract<Food, { readonly kind: 'wet' }>): number =>
    caloriesOf((quarterCans * wetFood.canGrams) / QUARTERS_PER_CAN, wetFood);
