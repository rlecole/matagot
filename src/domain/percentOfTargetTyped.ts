import type { Cat } from './cat';
import { GRAMS_PER_KG } from './foodCalories';
import { foodOrNoneIn, type FoodCatalog } from './foodCatalog';
import { dailyGramsIn, withDailyGrams } from './pellets';
import { WHOLE_PERCENT } from './wholePercent';

// The percent typed for a pellet food sets its daily grams, to the whole gram, a half up. Undefined, and the Cat stays
// as it is, when it has no Calorie target, when the food is not Pellets of the Food catalog, or when what is typed is
// refused: the percent field reads what it is given as the daily grams field does.
export const changePercentOfTarget = (
    cat: Cat,
    catalog: FoodCatalog,
    foodId: string,
    text: string,
): Cat | undefined => {
    const percent = dailyGramsIn(text);
    const food = foodOrNoneIn(catalog, foodId);
    if (percent === 'refused' || cat.calorieTarget === undefined || food?.kind !== 'pellets') {
        return undefined;
    }
    const kcal = (percent * cat.calorieTarget) / WHOLE_PERCENT;
    return withDailyGrams(cat, foodId, Math.round((kcal * GRAMS_PER_KG) / food.calorieFigure));
};
