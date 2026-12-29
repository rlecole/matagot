import type { Cat } from './cat';
import { GRAMS_PER_KG } from './foodCalories';
import { foodOrNoneIn, type FoodCatalog } from './foodCatalog';
import { dailyGramsIn, withDailyGrams } from './pellets';
import { WHOLE_PERCENT } from './wholePercent';

// Read as the daily grams field reads, so it is refused the same way: a cleared field is 0%.
export const percentOfTargetIn = (text: string): number | 'refused' => dailyGramsIn(text);

// The percent typed for a pellet food sets its daily grams, to the whole gram, a half up. Undefined, and the Cat stays
// as it is, when it has no Calorie target, when the food is not Pellets of the Food catalog, or when what is typed is
// refused.
export const changePercentOfTarget = (
    cat: Cat,
    catalog: FoodCatalog,
    foodId: string,
    text: string,
): Cat | undefined => {
    const percent = percentOfTargetIn(text);
    const food = foodOrNoneIn(catalog, foodId);
    if (percent === 'refused' || cat.calorieTarget === undefined || food?.kind !== 'pellets') {
        return undefined;
    }
    // Multiplied before it is divided, so that an exact half gram stays exact.
    const grams = (percent * cat.calorieTarget * GRAMS_PER_KG) / (WHOLE_PERCENT * food.calorieFigure);
    return withDailyGrams(cat, foodId, Math.round(grams));
};
