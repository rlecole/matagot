import { describe, expect, it } from 'vitest';
import { chooseServingTime } from './chooseServingTime';
import { aCat } from './mocks/aCat';
import { aPellets } from './mocks/aPellets';
import { aWetFood } from './mocks/aWetFood';

const EATEN = aWetFood({ foodId: 'eaten', dailyQuarterCans: 3, servingTime: 'both' });

describe('chooseServingTime', () => {
    const eating = aCat({ wetFoods: [EATEN, aWetFood({ foodId: 'by-activity', dailyQuarterCans: 2 })] });

    it('sets the Serving time of one Wet food, its Cans and the other foods unchanged', () => {
        expect(chooseServingTime(eating, 'by-activity', 'morning')?.wetFoods).toEqual([
            EATEN,
            aWetFood({ foodId: 'by-activity', dailyQuarterCans: 2, servingTime: 'morning' }),
        ]);
        expect(chooseServingTime(eating, 'by-activity', 'both')?.wetFoods[1]).toHaveProperty('servingTime', 'both');
    });

    it('leaves the daily grams of the Pellets unchanged', () => {
        const pellets = [aPellets({ foodId: 'pellets', dailyGrams: 52 })];
        const cat = aCat({ pellets, wetFoods: [aWetFood({ foodId: 'by-activity', dailyQuarterCans: 2 })] });

        expect(chooseServingTime(cat, 'by-activity', 'morning')?.pellets).toEqual(pellets);
    });

    it('refuses a value that is not a Serving time', () => {
        expect(chooseServingTime(eating, 'by-activity', 'noon')).toBeUndefined();
    });
});
