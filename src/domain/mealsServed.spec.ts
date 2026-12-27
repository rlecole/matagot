import { describe, expect, it } from 'vitest';
import { mealsServed } from './mealsServed';
import { aCat } from './mocks/aCat';
import { aFood } from './mocks/aFood';

const CATALOG = [aFood({ id: 'pellets', name: 'Some Pellets' })];
const PELLETS = [{ foodId: 'pellets', share: 100 }];

describe('mealsServed', () => {
    it("gives the Cat's Ration and what each Meal serves", () => {
        const meals = mealsServed(aCat({ portionSize: 100, morningShare: 60, pellets: PELLETS }), CATALOG);

        expect(meals).toMatchObject({
            kind: 'served',
            ration: { kind: 'served', pellets: [{ dailyGrams: 50 }] },
            morning: { pellets: [{ grams: 30 }], wetFoods: [] },
            evening: { pellets: [{ grams: 20 }], wetFoods: [] },
        });
    });

    it('serves nothing at either Meal to a Cat with no food', () => {
        expect(mealsServed(aCat(), CATALOG)).toEqual({
            kind: 'served',
            ration: { kind: 'no-food' },
            morning: { pellets: [], wetFoods: [] },
            evening: { pellets: [], wetFoods: [] },
        });
    });

    it('gives the food with no Program instead of any Meal', () => {
        const meals = mealsServed(aCat({ referenceWeightLb: 13, pellets: PELLETS }), CATALOG);

        expect(meals).toMatchObject({ kind: 'no-program', problem: { foodName: 'Some Pellets' } });
        expect(meals).not.toHaveProperty('morning');
    });
});
