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
    readonly pellets: readonly {
        readonly foodId: string;
        // The food's Guide column, set when it has a Feeding guide.
        readonly column?: string;
        // Whole and never below 0, set by the Owner.
        readonly dailyGrams: number;
    }[];
    readonly wetFoods: readonly {
        readonly foodId: string;
        // The food's Guide column, set when it has a Feeding guide.
        readonly column?: string;
        // Cans are counted in whole quarter-Cans.
        readonly dailyQuarterCans: number;
        readonly servingTime: ServingTime;
    }[];
}
