import type { ACTIVITY_LEVELS } from './food';
import type { ServingTime } from './servingTime';

export interface Cat {
    readonly id: string;
    readonly name: string;
    readonly measuredWeightLb?: number;
    readonly activityLevel: (typeof ACTIVITY_LEVELS)[number];
    // A whole percent of the Day's calories, given at the morning Meal.
    readonly morningShare: number;
    // Whole kcal a day, above 0. It never changes an amount.
    readonly calorieTarget?: number;
    // Each pellet food's own daily grams, whole and never below 0, set by the Owner.
    readonly pellets: readonly { readonly foodId: string; readonly dailyGrams: number }[];
    readonly wetFoods: readonly {
        readonly foodId: string;
        // Set only when the food's Feeding guide is not organised by Activity level.
        readonly column?: string;
        // Cans are counted in whole quarter-Cans.
        readonly dailyQuarterCans: number;
        readonly servingTime: ServingTime;
    }[];
}
