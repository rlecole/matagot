import { QUARTERS_PER_CAN } from './canAmount';
import type { Cat } from './cat';
import type { Food } from './food';
import type { FoodCatalog } from './foodCatalog';
import { FoodLeftCatalog } from './foodLeftCatalog';
import type { ServedRation } from './ration';
import { readRation } from './readRation';

const GRAMS_PER_KG = 1000;

// Unrounded.
export const caloriesOf = (grams: number, food: Food): number => (grams * food.calorieFigure) / GRAMS_PER_KG;

interface FoodCalories {
    readonly foodId: string;
    // Unrounded.
    readonly kcal: number;
}

// Each food's calories, counted on the grams served, so the figure is the day as it is on the tiles.
export const caloriesOfFoods = ({ pellets, wetFoods }: ServedRation): readonly FoodCalories[] => [
    ...pellets.map(({ food, dailyGrams }) => ({
        foodId: food.id,
        kcal: caloriesOf(dailyGrams, food),
    })),
    ...wetFoods.map(({ food, morningQuarterCans, eveningQuarterCans }) => {
        const grams = ((morningQuarterCans + eveningQuarterCans) * food.canGrams) / QUARTERS_PER_CAN;
        return { foodId: food.id, kcal: caloriesOf(grams, food) };
    }),
];

export const daysCalories = (ration: ServedRation): number =>
    Math.round(caloriesOfFoods(ration).reduce((sum, { kcal }) => sum + kcal, 0));

// None for a Cat served nothing: one with no food, or with a food that has left the Food catalog.
export const daysCaloriesOf = (cat: Cat, catalog: FoodCatalog): number | undefined => {
    const ration = readRation(cat, catalog);
    return ration instanceof FoodLeftCatalog || ration.kind === 'no-food' ? undefined : daysCalories(ration);
};
