import type { ACTIVITY_LEVELS } from './food';

export interface Cat {
    readonly id: string;
    readonly name: string;
    readonly referenceWeightLb: number;
    readonly measuredWeightLb?: number;
    readonly activityLevel: (typeof ACTIVITY_LEVELS)[number];
    // Whole percents.
    readonly portionSize: number;
    readonly morningShare: number;
    // Whole kcal a day, above 0. It never changes an amount.
    readonly calorieTarget?: number;
    // Shares are whole percents adding up to 100.
    readonly pellets: readonly { readonly foodId: string; readonly share: number }[];
    readonly wetFoods: readonly {
        readonly foodId: string;
        // Set only when the food's Feeding guide is not organised by Activity level.
        readonly column?: string;
        // Cans are counted in whole quarter-Cans.
        readonly morningQuarterCans: number;
        readonly eveningQuarterCans: number;
    }[];
}
