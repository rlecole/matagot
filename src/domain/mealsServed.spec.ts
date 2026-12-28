import { describe, expect, it } from 'vitest';
import { mealsServed } from './mealsServed';
import { aCat } from './mocks/aCat';
import { aFood } from './mocks/aFood';

const CATALOG = [aFood({ id: 'pellets', name: 'Some Pellets' })];
const PELLETS = [{ foodId: 'pellets', dailyGrams: 50 }];

describe('mealsServed', () => {
    it("gives the Cat's Ration and what each Meal serves", () => {
        const meals = mealsServed(aCat({ morningShare: 60, pellets: PELLETS }), CATALOG);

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

    it('gives the food that has left the Food catalog instead of any Meal', () => {
        const meals = mealsServed(aCat({ pellets: [{ foodId: 'gone', dailyGrams: 50 }] }), CATALOG);

        expect(meals).toMatchObject({ kind: 'food-left-catalog', problem: { foodName: 'gone' } });
        expect(meals).not.toHaveProperty('morning');
    });
});
