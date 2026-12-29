import { describe, expect, it } from 'vitest';
import { aCat } from './mocks/aCat';
import { aPellets } from './mocks/aPellets';
import { aWetFood } from './mocks/aWetFood';
import { isSplitByMorningShare, morningShareEnds, morningShareOf } from './morningShare';

describe('morningShareEnds', () => {
    it("labels each Meal with its part of the Day's calories", () => {
        expect(morningShareEnds(aCat({ morningShare: 60 }))).toEqual({ morning: '60%', evening: '40%' });
    });

    it('says none for a Meal given no part of the day and all for the Meal given all of it', () => {
        expect(morningShareEnds(aCat({ morningShare: 0 }))).toEqual({ morning: 'none', evening: 'all' });
        expect(morningShareEnds(aCat({ morningShare: 100 }))).toEqual({ morning: 'all', evening: 'none' });
    });

    it('gives a percentage, not none or all, one step away from the extremes', () => {
        expect(morningShareEnds(aCat({ morningShare: 5 }))).toEqual({ morning: '5%', evening: '95%' });
        expect(morningShareEnds(aCat({ morningShare: 95 }))).toEqual({ morning: '95%', evening: '5%' });
    });
});

describe('morningShareOf', () => {
    it('reads a whole percentage from 0 to 100 on the 5% grid', () => {
        expect(['0', '25', '100'].map(morningShareOf)).toEqual([0, 25, 100]);
    });

    it('refuses a value off the grid, out of range or not a whole number', () => {
        for (const value of ['33', '105', '1e1']) {
            expect(morningShareOf(value)).toBeUndefined();
        }
    });
});

describe('isSplitByMorningShare', () => {
    const MORNING_PELLETS = aPellets({ servingTime: 'morning' });
    const EVENING_PELLETS = aPellets({ foodId: 'other-pellets', servingTime: 'evening' });
    const MORNING_WET_FOOD = aWetFood({ servingTime: 'morning' });

    it('is not when no food is served at both Meals: the Serving times set the split', () => {
        const cat = aCat({ pellets: [MORNING_PELLETS, EVENING_PELLETS], wetFoods: [MORNING_WET_FOOD] });

        expect(isSplitByMorningShare(cat)).toBe(false);
    });

    it('is not for a Cat with only pellets, all at one Meal', () => {
        expect(isSplitByMorningShare(aCat({ pellets: [MORNING_PELLETS], wetFoods: [] }))).toBe(false);
    });

    it('is not for a Cat with only Wet food, all at one Meal', () => {
        expect(isSplitByMorningShare(aCat({ pellets: [], wetFoods: [MORNING_WET_FOOD] }))).toBe(false);
    });

    it('is when one pellet food is served at both Meals', () => {
        const cat = aCat({
            pellets: [MORNING_PELLETS, aPellets({ servingTime: 'both' })],
            wetFoods: [MORNING_WET_FOOD],
        });

        expect(isSplitByMorningShare(cat)).toBe(true);
    });

    it('is when one Wet food is served at both Meals', () => {
        const cat = aCat({ pellets: [EVENING_PELLETS], wetFoods: [aWetFood({ servingTime: 'both' })] });

        expect(isSplitByMorningShare(cat)).toBe(true);
    });

    it('is for a Cat with no food', () => {
        expect(isSplitByMorningShare(aCat({ pellets: [], wetFoods: [] }))).toBe(true);
    });
});
