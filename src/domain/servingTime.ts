import { WHOLE_PERCENT } from './wholePercent';

export const SERVING_TIMES = ['both', 'morning', 'evening'] as const;

export type ServingTime = (typeof SERVING_TIMES)[number];

export const servingTimeIn = (value: unknown): ServingTime | undefined =>
    SERVING_TIMES.find((known) => known === value);

interface DailyCans {
    // Whole quarter-Cans.
    readonly dailyQuarterCans: number;
    readonly servingTime: ServingTime;
}

// At both Meals, the morning gets its Morning share of the day's quarter-Cans, to the nearest quarter, a half going
// to the morning; the evening gets the rest.
export const morningQuarterCansOf = ({ dailyQuarterCans, servingTime }: DailyCans, morningShare: number): number => {
    switch (servingTime) {
        case 'morning':
            return dailyQuarterCans;
        case 'evening':
            return 0;
        case 'both':
            return Math.round((dailyQuarterCans * morningShare) / WHOLE_PERCENT);
    }
};
