import { WHOLE_PERCENT } from '@/domain/wholePercent';

// A whole percent, a half up.
export const percentOfCalorieTarget = (kcal: number, calorieTarget: number): number =>
    Math.round((kcal * WHOLE_PERCENT) / calorieTarget);

export interface CaloriesShown {
    readonly kcal: number;
    // With a Calorie target only.
    readonly percentOfTarget?: number;
}

// The calories and their percent of the Calorie target, each rounded from the unrounded calories.
export const caloriesAgainstTarget = (kcal: number, calorieTarget: number | undefined): CaloriesShown =>
    calorieTarget === undefined
        ? { kcal: Math.round(kcal) }
        : { kcal: Math.round(kcal), percentOfTarget: percentOfCalorieTarget(kcal, calorieTarget) };
