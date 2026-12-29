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

export interface FoodCalories {
    readonly foodId: string;
    readonly kcal: number;
}

interface FoodsServed {
    readonly pellets: readonly { readonly food: Food; readonly dailyGrams: number }[];
    readonly wetFoods: readonly {
        readonly food: Extract<Food, { readonly kind: 'wet' }>;
        readonly dailyQuarterCans: number;
    }[];
}

// Unrounded.
export const caloriesOfFoods = ({ pellets, wetFoods }: FoodsServed): readonly FoodCalories[] => [
    ...pellets.map(({ food, dailyGrams }) => ({ foodId: food.id, kcal: caloriesOf(dailyGrams, food) })),
    ...wetFoods.map(({ food, dailyQuarterCans }) => ({
        foodId: food.id,
        kcal: caloriesOfCans(dailyQuarterCans, food),
    })),
];

// Each food rounded on its own, so the figures may add up to 1 kcal off the Day's calories. A food that has left the
// Food catalog, or that it holds as the other kind, gets none; the others still get theirs.
export const caloriesOfEachFood = (cat: Cat, catalog: FoodCatalog): readonly FoodCalories[] =>
    caloriesOfFoods({
        pellets: cat.pellets.flatMap(({ foodId, dailyGrams }) => {
            const food = foodOrNoneIn(catalog, foodId);
            return food?.kind === 'pellets' ? [{ food, dailyGrams }] : [];
        }),
        wetFoods: cat.wetFoods.flatMap(({ foodId, dailyQuarterCans }) => {
            const food = foodOrNoneIn(catalog, foodId);
            return food?.kind === 'wet' ? [{ food, dailyQuarterCans }] : [];
        }),
    }).map(({ foodId, kcal }) => ({ foodId, kcal: Math.round(kcal) }));
