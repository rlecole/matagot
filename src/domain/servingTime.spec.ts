import { describe, expect, it } from 'vitest';
import {
    AT_BOTH_MEALS,
    isAtBothMeals,
    isServedAtMorningOnly,
    isServedAt,
    morningPartOf,
    morningQuarterCansOf,
    servingTimeIn,
} from './servingTime';

describe('morningQuarterCansOf', () => {
    it('gives every quarter-Can to the morning for a Wet food served at the morning Meal only', () => {
        expect(morningQuarterCansOf({ dailyQuarterCans: 6, servingTime: 'morning' }, 50)).toBe(6);
    });

    it('gives none to the morning for a Wet food served at the evening Meal only', () => {
        expect(morningQuarterCansOf({ dailyQuarterCans: 6, servingTime: 'evening' }, 50)).toBe(0);
    });

    it('splits a Wet food served at both Meals by the Morning share: one Can at 50% gives half a Can', () => {
        expect(morningQuarterCansOf({ dailyQuarterCans: 4, servingTime: 'both' }, 50)).toBe(2);
    });

    it('rounds to the nearest quarter-Can: three quarter-Cans at 45% give one quarter to the morning', () => {
        expect(morningQuarterCansOf({ dailyQuarterCans: 3, servingTime: 'both' }, 45)).toBe(1);
    });

    it('gives a half quarter-Can to the morning: three quarter-Cans at 50% give half a Can', () => {
        expect(morningQuarterCansOf({ dailyQuarterCans: 3, servingTime: 'both' }, 50)).toBe(2);
    });
});

describe('servingTimeIn', () => {
    it('gives the Serving time a value names, and none for any other value', () => {
        expect(servingTimeIn('both')).toBe('both');
        expect(servingTimeIn('morning')).toBe('morning');
        expect(servingTimeIn('evening')).toBe('evening');
        expect(servingTimeIn('noon')).toBeUndefined();
        expect(servingTimeIn(1)).toBeUndefined();
    });
});

describe('morningPartOf', () => {
    it('gives the whole to a food served at the morning Meal only, and none to the evening Meal only', () => {
        expect(morningPartOf('morning', 7, () => 3)).toBe(7);
        expect(morningPartOf('evening', 7, () => 3)).toBe(0);
    });

    it('gives a food served at both Meals the part the split gives', () => {
        expect(morningPartOf(AT_BOTH_MEALS, 7, () => 3)).toBe(3);
    });
});

describe('isAtBothMeals', () => {
    it('is true for a food served at both Meals only', () => {
        expect(isAtBothMeals({ servingTime: 'both' })).toBe(true);
        expect(isAtBothMeals({ servingTime: 'morning' })).toBe(false);
        expect(isAtBothMeals({ servingTime: 'evening' })).toBe(false);
    });
});

describe('isServedAt', () => {
    it('serves a Serving time at one Meal only at that Meal', () => {
        expect(isServedAt('morning', 'morning')).toBe(true);
        expect(isServedAt('evening', 'evening')).toBe(true);
    });
});

describe('isServedAtMorningOnly', () => {
    it('is true for a food served at the morning Meal only', () => {
        expect(isServedAtMorningOnly({ servingTime: 'morning' })).toBe(true);
        expect(isServedAtMorningOnly({ servingTime: 'evening' })).toBe(false);
        expect(isServedAtMorningOnly({ servingTime: 'both' })).toBe(false);
    });
});
