import type { Cat } from './cat';
import { daysCalories, servedOnly } from './daysCalories';
import type { FoodLeftCatalog } from './foodLeftCatalog';
import { isPositiveWholeNumber } from './positiveWholeNumber';
import type { Ration } from './ration';
import { clearableFieldIn, wholeNumberIn } from './typedText';
import { WHOLE_PERCENT } from './wholePercent';

export const isCalorieTarget = (kcal: number): boolean => isPositiveWholeNumber(kcal);

// Undefined when the field is cleared.
export const calorieTargetIn = (text: string): number | undefined | 'refused' =>
    clearableFieldIn(text, (trimmed) => {
        const kcal = wholeNumberIn(trimmed);
        return kcal !== undefined && isCalorieTarget(kcal) ? kcal : undefined;
    });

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

export interface DaysCaloriesShown {
    readonly kcal: number;
    // With a Calorie target only.
    readonly percentOfTarget?: number;
}

// What a card says of the day: nothing for a Cat served nothing, the Day's calories alone with no Calorie target.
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
