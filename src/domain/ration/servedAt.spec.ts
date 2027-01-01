import { describe, expect, it } from 'vitest';
import { aFood } from '@/domain/mocks/aFood';
import { aRationPellets, aRationWetFood, aServedRation } from '@/domain/mocks/aServedRation';
import { servedAt } from './servedAt';

const PELLETS = aFood({ id: 'pellets' });
const WET_FOOD = aFood({ id: 'wet-food', kind: 'wet' });

const RATION = aServedRation({
    pellets: [aRationPellets({ food: PELLETS, dailyGrams: 30, morningGrams: 18, eveningGrams: 12 })],
    wetFoods: [aRationWetFood({ food: WET_FOOD, dailyQuarterCans: 2, morningQuarterCans: 0 })],
});

describe('servedAt', () => {
    it('gives the grams of each Pellets and the Cans of each Wet food at the evening Meal', () => {
        expect(servedAt(RATION, 'evening')).toEqual({
            pellets: [{ food: PELLETS, grams: 12 }],
            wetFoods: [{ food: WET_FOOD, quarterCans: 2 }],
        });
    });

    it('leaves out a Wet food with no Can at the morning Meal', () => {
        expect(servedAt(RATION, 'morning')).toEqual({ pellets: [{ food: PELLETS, grams: 18 }], wetFoods: [] });
    });

    it('serves at the evening Meal the Cans of a Wet food the morning Meal leaves: 3 quarter-Cans, 2 then 1', () => {
        const wetFoods = [aRationWetFood({ food: WET_FOOD, dailyQuarterCans: 3, morningQuarterCans: 2 })];

        expect([
            servedAt(aServedRation({ wetFoods }), 'morning'),
            servedAt(aServedRation({ wetFoods }), 'evening'),
        ]).toMatchObject([{ wetFoods: [{ quarterCans: 2 }] }, { wetFoods: [{ quarterCans: 1 }] }]);
    });

    it('leaves out of the morning Meal a pellet food at evening only, so that Meal serves nothing', () => {
        const pellets = [aRationPellets({ servingTime: 'evening', morningGrams: 0, eveningGrams: 30 })];

        expect(servedAt(aServedRation({ pellets, wetFoods: [] }), 'morning')).toEqual({ pellets: [], wetFoods: [] });
    });

    it('leaves out of the evening Meal a pellet food at morning only', () => {
        const pellets = [aRationPellets({ servingTime: 'morning', morningGrams: 30, eveningGrams: 0 })];

        expect(servedAt(aServedRation({ pellets }), 'evening').pellets).toEqual([]);
    });

    it('keeps at 0 g a pellet food at both Meals that the Ration gives none at that Meal', () => {
        const pellets = [aRationPellets({ food: PELLETS, servingTime: 'both', morningGrams: 0, eveningGrams: 30 })];

        expect(servedAt(aServedRation({ pellets }), 'morning').pellets).toEqual([{ food: PELLETS, grams: 0 }]);
    });

    it('keeps at both Meals, at 0 g, a pellet food just added', () => {
        const ration = aServedRation({
            pellets: [aRationPellets({ food: PELLETS, dailyGrams: 0, morningGrams: 0, eveningGrams: 0 })],
        });

        expect([servedAt(ration, 'morning').pellets, servedAt(ration, 'evening').pellets]).toEqual([
            [{ food: PELLETS, grams: 0 }],
            [{ food: PELLETS, grams: 0 }],
        ]);
    });

    it('serves nothing at either Meal to a Cat with no food', () => {
        expect(servedAt({ kind: 'no-food' }, 'morning')).toEqual({ pellets: [], wetFoods: [] });
    });
});
