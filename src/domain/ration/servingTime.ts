import { WHOLE_PERCENT } from '@/domain/wholePercent';

export const SERVING_TIMES = ['both', 'morning', 'evening'] as const;

export type ServingTime = (typeof SERVING_TIMES)[number];

// What a pellet food opens or starts at, and what a Morning share splits.
export const AT_BOTH_MEALS = 'both' as const satisfies ServingTime;

export const isAtBothMeals = ({ servingTime }: { readonly servingTime: ServingTime }): boolean =>
    servingTime === AT_BOTH_MEALS;

export const isServedAtMorningOnly = ({ servingTime }: { readonly servingTime: ServingTime }): boolean => {
    switch (servingTime) {
        case 'morning':
            return true;
        case 'evening':
        case AT_BOTH_MEALS:
            return false;
    }
};

// The morning's part of a food's whole day: all of it at the morning Meal only, none at the evening Meal only, and
// what `splitAtBothMeals` gives at both Meals.
export const morningPartOf = (servingTime: ServingTime, whole: number, splitAtBothMeals: () => number): number => {
    switch (servingTime) {
        case 'morning':
            return whole;
        case 'evening':
            return 0;
        case AT_BOTH_MEALS:
            return splitAtBothMeals();
    }
};

export type Meal = 'morning' | 'evening';

export const isServedAt = (servingTime: ServingTime, meal: Meal): boolean => {
    switch (servingTime) {
        case 'morning':
        case 'evening':
            return servingTime === meal;
        case AT_BOTH_MEALS:
            return true;
    }
};

export const servingTimeIn = (value: unknown): ServingTime | undefined =>
    SERVING_TIMES.find((known) => known === value);

interface DailyCans {
    // Whole quarter-Cans.
    readonly dailyQuarterCans: number;
    readonly servingTime: ServingTime;
}

// At both Meals, the morning gets its Morning share of the day's quarter-Cans, to the nearest quarter, a half going
// to the morning; the evening gets the rest.
export const morningQuarterCansOf = ({ dailyQuarterCans, servingTime }: DailyCans, morningShare: number): number =>
    morningPartOf(servingTime, dailyQuarterCans, () => Math.round((dailyQuarterCans * morningShare) / WHOLE_PERCENT));
