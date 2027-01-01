import { describe, expect, it } from 'vitest';
import { aCat } from '@/domain/mocks/aCat';
import { aPellets } from '@/domain/mocks/aPellets';
import { aWetFood } from '@/domain/mocks/aWetFood';
import { isSplitByMorningShare } from './morningShare';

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
