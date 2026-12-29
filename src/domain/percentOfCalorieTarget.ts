import { WHOLE_PERCENT } from './wholePercent';

// A whole percent, a half up.
export const percentOfCalorieTarget = (kcal: number, calorieTarget: number): number =>
    Math.round((kcal * WHOLE_PERCENT) / calorieTarget);
