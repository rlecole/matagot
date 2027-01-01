import type { ServingTime } from '@/domain/ration/servingTime';

// A food a Cat eats, by its identifier in the Food catalog.
export interface FoodEaten {
    readonly foodId: string;
    // The food's Guide column, set when it has a Feeding guide.
    readonly column?: string;
}

export interface Cat {
    readonly id: string;
    readonly name: string;
    readonly measuredWeightLb?: number;
    // A whole percent of the Day's calories, given at the morning Meal.
    readonly morningShare: number;
    // Whole kcal a day, above 0. It never changes an amount.
    readonly calorieTarget?: number;
    readonly pellets: readonly (FoodEaten & {
        // Whole and never below 0, set by the Owner.
        readonly dailyGrams: number;
        readonly servingTime: ServingTime;
    })[];
    readonly wetFoods: readonly (FoodEaten & {
        // Cans are counted in whole quarter-Cans.
        readonly dailyQuarterCans: number;
        readonly servingTime: ServingTime;
    })[];
}
