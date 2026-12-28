import type { ACTIVITY_LEVELS } from './food';

export interface Cat {
    readonly id: string;
    readonly name: string;
    readonly referenceWeightLb: number;
    readonly measuredWeightLb?: number;
    readonly activityLevel: (typeof ACTIVITY_LEVELS)[number];
    // A whole percent.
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
        readonly morningQuarterCans: number;
        readonly eveningQuarterCans: number;
    }[];
}
