import { gramsForPercentOfTarget } from '@/domain/calories/foodCalories';
import { foodOrNoneOf, type FoodCatalog } from '@/domain/food/foodCatalog';
import { startingColumn } from '@/domain/food/guideColumns';
import { AT_BOTH_MEALS } from '@/domain/ration/servingTime';
import { foodsOfferedToAdd } from './choicesOffered';
import type { Cat } from './cat';

// The other foods keep their grams.
export const withDailyGrams = (cat: Cat, foodId: string, dailyGrams: number): Cat => ({
    ...cat,
    pellets: cat.pellets.map((pellets) => (pellets.foodId === foodId ? { ...pellets, dailyGrams } : pellets)),
});

// The percent of the Calorie target sets the food's daily grams, to the whole gram, a half up. Undefined, and the Cat
// stays as it is, when it has no Calorie target or when the food is not Pellets of the Food catalog.
export const withPercentOfTarget = (
    cat: Cat,
    catalog: FoodCatalog,
    foodId: string,
    percent: number,
): Cat | undefined => {
    const food = foodOrNoneOf(catalog, foodId, 'pellets');
    if (cat.calorieTarget === undefined || food === undefined) {
        return undefined;
    }
    return withDailyGrams(cat, foodId, Math.round(gramsForPercentOfTarget(percent, cat.calorieTarget, food)));
};

// A food the Cat may not add (eaten already, not Pellets) adds nothing.
export const addOfferedPellets = (cat: Cat, catalog: FoodCatalog, foodId: string): Cat | undefined => {
    const food = foodsOfferedToAdd(cat, catalog, 'pellets').find(({ id }) => id === foodId);
    return (
        food && {
            ...cat,
            pellets: [...cat.pellets, { foodId, ...startingColumn(food), dailyGrams: 0, servingTime: AT_BOTH_MEALS }],
        }
    );
};

export const removePellets = (cat: Cat, foodId: string): Cat => ({
    ...cat,
    pellets: cat.pellets.filter((pellets) => pellets.foodId !== foodId),
});
