// The record types of the Settings file, the one the owner keeps in Google Drive.

export const ACTIVITY_LEVELS = ['low', 'normal', 'high'] as const;

export type ActivityLevel = (typeof ACTIVITY_LEVELS)[number];

export interface PelletChoice {
    readonly foodId: string;
    // A whole percent; a Cat's Shares add up to 100.
    readonly sharePercent: number;
}

export interface WetFoodChoice {
    readonly foodId: string;
    // Set only when the food's Feeding guide is not organised by Activity level.
    readonly guideColumn?: string;
    // Whole numbers of quarter-Cans: 3 is three quarters of a Can.
    readonly morningQuarterCans: number;
    readonly eveningQuarterCans: number;
}

export interface Cat {
    readonly id: string;
    readonly name: string;
    readonly referenceWeightLb: number;
    // One decimal, when recorded.
    readonly measuredWeightLb?: number;
    readonly activityLevel: ActivityLevel;
    // Whole percents; the Morning share runs from 0 to 100.
    readonly portionSizePercent: number;
    readonly morningSharePercent: number;
    readonly pellets: readonly PelletChoice[];
    readonly wetFoods: readonly WetFoodChoice[];
}

export interface Settings {
    readonly formatVersion: number;
    readonly cats: readonly Cat[];
}
