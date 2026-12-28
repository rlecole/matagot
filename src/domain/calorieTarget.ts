import type { Cat } from './cat';
import { daysCalories, servedOnly } from './daysCalories';
import type { FoodLeftCatalog } from './foodLeftCatalog';
import type { Ration } from './ration';
import { WHOLE_PERCENT } from './wholePercent';

const WHOLE_KCAL = /^\d+$/;

// Undefined when the field is cleared.
type CalorieTargetTyped = number | undefined | 'refused';

export const calorieTargetIn = (text: string): CalorieTargetTyped => {
    const trimmed = text.trim();
    if (trimmed === '') {
        return undefined;
    }
    const kcal = Number(trimmed);
    return WHOLE_KCAL.test(trimmed) && kcal > 0 ? kcal : 'refused';
};

export const withCalorieTarget = (cat: Cat, kcal: number | undefined): Cat => {
    const { calorieTarget: replaced, ...untargeted } = cat;
    return kcal === undefined ? untargeted : { ...untargeted, calorieTarget: kcal };
};

// Undefined when the Calorie target typed is refused: the Cat stays as it is.
export const changeCalorieTarget = (cat: Cat, text: string): Cat | undefined => {
    const kcal = calorieTargetIn(text);
    return kcal === 'refused' ? undefined : withCalorieTarget(cat, kcal);
};

// A whole percent, a half up.
export const percentOfCalorieTarget = (daysCalories: number, calorieTarget: number): number =>
    Math.round((daysCalories * WHOLE_PERCENT) / calorieTarget);

interface DaysCaloriesShown {
    readonly kcal: number;
    // With a Calorie target only.
    readonly percentOfTarget?: number;
}

// What a card says of the day: nothing when nothing is served, the Day's calories alone with no Calorie target.
export const daysCaloriesAgainstTarget = (
    ration: Ration | FoodLeftCatalog,
    calorieTarget: number | undefined,
): DaysCaloriesShown | undefined => {
    const served = servedOnly(ration);
    if (served === undefined) {
        return undefined;
    }
    const kcal = daysCalories(served);
    return calorieTarget === undefined
        ? { kcal }
        : { kcal, percentOfTarget: percentOfCalorieTarget(kcal, calorieTarget) };
};
