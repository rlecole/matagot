import type { Cat } from './cat';
import { daysCalories, servedOnly } from './daysCalories';
import type { FoodLeftCatalog } from './foodLeftCatalog';
import { caloriesAgainstTarget, type CaloriesShown } from './percentOfCalorieTarget';
import { isPositiveWholeNumber } from './positiveWholeNumber';
import type { Ration } from './ration';
import { clearableFieldIn, wholeNumberIn } from './typedText';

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
