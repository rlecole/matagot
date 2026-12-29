import { describe, expect, it } from 'vitest';
import { parseFoodCatalog } from './foodCatalog';
import shippedCatalog from './foodCatalogFile.json';
import { mealsServed } from './mealsServed';
import { aCat } from './mocks/aCat';
import { aFood } from './mocks/aFood';
import { aPellets } from './mocks/aPellets';
import { aWetFood } from './mocks/aWetFood';
import { CAT_A_WET_FOOD, workedCatA } from './mocks/workedCats';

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

    it('lists at each Meal only the foods served there, with nothing at both Meals: half a Can, then 30 g', () => {
        const cat = workedCatA({
            pellets: [aPellets({ foodId: 'digestive-care', dailyGrams: 30, servingTime: 'evening' })],
            wetFoods: [aWetFood({ ...CAT_A_WET_FOOD, servingTime: 'morning' })],
        });

        const meals = mealsServed(cat, parseFoodCatalog(shippedCatalog));

        expect(meals).toMatchObject({
            morning: { pellets: [], wetFoods: [{ food: { name: 'Digestive Care Loaf in Sauce' }, quarterCans: 2 }] },
            evening: { pellets: [{ food: { name: 'Digestive Care' }, grams: 30 }], wetFoods: [] },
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

        expect(meals).toMatchObject({ kind: 'food-left-catalog', ration: { foodName: 'gone' } });
        expect(meals).not.toHaveProperty('morning');
    });
});
