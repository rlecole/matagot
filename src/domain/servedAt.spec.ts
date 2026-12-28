import { describe, expect, it } from 'vitest';
import { aFood } from './mocks/aFood';
import { aServedRation } from './mocks/aServedRation';
import { servedAt } from './servedAt';

const PELLETS = aFood({ id: 'pellets' });
const WET_FOOD = aFood({ id: 'wet-food', kind: 'wet' });

const RATION = aServedRation({
    pellets: [{ food: PELLETS, dailyGrams: 30, morningGrams: 18, eveningGrams: 12 }],
    wetFoods: [{ food: WET_FOOD, morningQuarterCans: 0, eveningQuarterCans: 2 }],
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

    it('keeps Pellets that fall to 0 g', () => {
        const pellets = [{ food: PELLETS, dailyGrams: 0, morningGrams: 0, eveningGrams: 0 }];

        expect(servedAt(aServedRation({ pellets, isOverTarget: true }), 'morning').pellets).toEqual([
            { food: PELLETS, grams: 0 },
        ]);
    });

    it('serves nothing at either Meal to a Cat with no food', () => {
        expect(servedAt({ kind: 'no-food' }, 'morning')).toEqual({ pellets: [], wetFoods: [] });
    });
});
