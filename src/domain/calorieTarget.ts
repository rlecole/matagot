import type { Cat } from './cat';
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

// Undefined when the Calorie target typed is refused: the Cat stays as it is.
export const changeCalorieTarget = (cat: Cat, text: string): Cat | undefined => {
    const kcal = calorieTargetIn(text);
    if (kcal === 'refused') {
        return undefined;
    }
    const { calorieTarget: replaced, ...untargeted } = cat;
    return kcal === undefined ? untargeted : { ...untargeted, calorieTarget: kcal };
};

// A whole percent, a half up.
export const percentOfCalorieTarget = (daysCalories: number, calorieTarget: number): number =>
    Math.round((daysCalories * WHOLE_PERCENT) / calorieTarget);
