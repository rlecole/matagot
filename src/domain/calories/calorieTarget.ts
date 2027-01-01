import type { Cat } from '@/domain/cat/cat';
import type { FoodLeftCatalog } from '@/domain/food/foodLeftCatalog';
import { isPositiveWholeNumber } from '@/domain/positiveWholeNumber';
import type { Ration } from '@/domain/ration/ration';
import { caloriesAgainstTarget, type CaloriesShown } from './percentOfCalorieTarget';
import { daysCalories, servedOnly } from './daysCalories';

export const isCalorieTarget = (kcal: number): boolean => isPositiveWholeNumber(kcal);

export const withCalorieTarget = (cat: Cat, kcal: number | undefined): Cat => {
    const { calorieTarget: replaced, ...untargeted } = cat;
    return kcal === undefined ? untargeted : { ...untargeted, calorieTarget: kcal };
};

export interface DaysCaloriesShown extends CaloriesShown {
    // The Calorie target the percent is of, given with it so that the two cannot part.
    readonly calorieTarget?: number;
}

// What the card and the settings screen say of the day: nothing for a Cat served nothing, the Day's calories alone
// with no Calorie target.
export const daysCaloriesAgainstTarget = (
    ration: Ration | FoodLeftCatalog,
    calorieTarget: number | undefined,
): DaysCaloriesShown | undefined => {
    const served = servedOnly(ration);
    if (served === undefined) {
        return undefined;
    }
    return { ...caloriesAgainstTarget(daysCalories(served), calorieTarget), calorieTarget };
};
