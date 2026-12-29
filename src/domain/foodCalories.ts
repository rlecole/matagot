import { QUARTERS_PER_CAN } from './canAmount';
import type { Cat } from './cat';
import type { Food } from './food';
import { foodOrNoneIn, type FoodCatalog } from './foodCatalog';

export const GRAMS_PER_KG = 1000;

// Unrounded.
export const caloriesOf = (grams: number, food: Food): number => (grams * food.calorieFigure) / GRAMS_PER_KG;

// Unrounded: a Wet food's grams are its quarter-Cans x its Can size / 4.
export const caloriesOfCans = (quarterCans: number, wetFood: Extract<Food, { readonly kind: 'wet' }>): number =>
    caloriesOf((quarterCans * wetFood.canGrams) / QUARTERS_PER_CAN, wetFood);

// In whole kcal.
export interface FoodDayCalories {
    readonly foodId: string;
    readonly kcal: number;
}

// Each food rounded on its own, so the figures may add up to 1 kcal off the Day's calories. A food that has left the
// Food catalog, or that it holds as the other kind, gets none; the others still get theirs.
export const caloriesOfEachFood = (cat: Cat, catalog: FoodCatalog): readonly FoodDayCalories[] => [
    ...cat.pellets.flatMap(({ foodId, dailyGrams }) => {
        const food = foodOrNoneIn(catalog, foodId);
        return food?.kind === 'pellets' ? [{ foodId, kcal: Math.round(caloriesOf(dailyGrams, food)) }] : [];
    }),
    ...cat.wetFoods.flatMap(({ foodId, dailyQuarterCans }) => {
        const food = foodOrNoneIn(catalog, foodId);
        return food?.kind === 'wet' ? [{ foodId, kcal: Math.round(caloriesOfCans(dailyQuarterCans, food)) }] : [];
    }),
];
