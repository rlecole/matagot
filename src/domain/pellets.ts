import type { Cat } from './cat';
import { foodsOfferedToAdd } from './choicesOffered';
import { gramsForPercentOfTarget } from './foodCalories';
import { foodNameIn, foodOrNoneIn, type FoodCatalog } from './foodCatalog';
import { type ColumnChoice, columnChoicesOf, startingColumn } from './guideColumns';
import { AT_BOTH_MEALS } from './servingTime';
import { clearableFieldIn, wholeNumberIn } from './typedText';

type Pellets = Cat['pellets'][number];

// Whole grams. An empty field reads as 0 g, so the Owner can clear it to type another number.
export const dailyGramsIn = (text: string): number | 'refused' => clearableFieldIn(text, wholeNumberIn) ?? 0;

// Undefined when the grams typed are refused: the Cat stays as it is.
export const changeDailyGrams = (cat: Cat, foodId: string, text: string): Cat | undefined => {
    const dailyGrams = dailyGramsIn(text);
    if (dailyGrams === 'refused') {
        return undefined;
    }
    return withDailyGrams(cat, foodId, dailyGrams);
};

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
    const food = foodOrNoneIn(catalog, foodId);
    if (cat.calorieTarget === undefined || food?.kind !== 'pellets') {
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

export interface PelletsShown extends Pellets {
    readonly name: string;
    readonly columnChoices: readonly ColumnChoice[];
}

export const pelletsShown = ({ pellets }: Cat, catalog: FoodCatalog): readonly PelletsShown[] =>
    pellets.map((food) => ({
        ...food,
        name: foodNameIn(catalog, food.foodId),
        columnChoices: columnChoicesOf(catalog, food.foodId),
    }));
