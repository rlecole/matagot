import type { Cat } from './cat';
import { caloriesOf, caloriesOfCans } from './foodCalories';
import type { FoodCatalog } from './foodCatalog';
import { FoodLeftCatalog } from './foodLeftCatalog';
import type { Ration, ServedRation } from './ration';
import { readRation } from './readRation';
import { sum } from './sum';

interface FoodKcal {
    readonly foodId: string;
    // Unrounded.
    readonly kcal: number;
}

// Each food's calories, counted on the grams served, so the figure is the day as it is on the tiles.
export const caloriesOfFoods = ({ pellets, wetFoods }: ServedRation): readonly FoodKcal[] => [
    ...pellets.map(({ food, dailyGrams }) => ({
        foodId: food.id,
        kcal: caloriesOf(dailyGrams, food),
    })),
    ...wetFoods.map(({ food, dailyQuarterCans }) => ({
        foodId: food.id,
        kcal: caloriesOfCans(dailyQuarterCans, food),
    })),
];

export const unroundedDaysCalories = (ration: ServedRation): number =>
    sum(caloriesOfFoods(ration).map(({ kcal }) => kcal));

export const daysCalories = (ration: ServedRation): number => Math.round(unroundedDaysCalories(ration));

// None when nothing is served: the Cat has no food, or a food that has left the Food catalog.
export const servedOnly = (ration: Ration | FoodLeftCatalog): ServedRation | undefined =>
    ration instanceof FoodLeftCatalog || ration.kind === 'no-food' ? undefined : ration;

// None for a Cat served nothing.
export const daysCaloriesServed = (cat: Cat, catalog: FoodCatalog): number | undefined => {
    const ration = servedOnly(readRation(cat, catalog));
    return ration && daysCalories(ration);
};
