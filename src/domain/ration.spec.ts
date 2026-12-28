import { describe, expect, it } from 'vitest';
import type { Cat } from './cat';
import { parseFoodCatalog } from './foodCatalog';
import shippedCatalog from './foodCatalogFile.json';
import { aCat } from './mocks/aCat';
import { aFood } from './mocks/aFood';
import { expectRefusalNaming } from './mocks/expectRefusalNaming';
import { ration } from './ration';

const CATALOG = parseFoodCatalog(shippedCatalog);
const catA = (fields: Partial<Cat> = {}): Cat =>
    aCat({
        activityLevel: 'low',
        morningShare: 60,
        pellets: [{ foodId: 'digestive-care', dailyGrams: 30 }],
        wetFoods: [{ foodId: 'digestive-care-loaf', morningQuarterCans: 0, eveningQuarterCans: 2 }],
        ...fields,
    });

describe('ration', () => {
    it("serves Cat A's 30 g of Digestive Care as 18 g in the morning and 12 g in the evening", () => {
        expect(ration(catA(), CATALOG)).toMatchObject({
            pellets: [{ food: { id: 'digestive-care' }, dailyGrams: 30, morningGrams: 18, eveningGrams: 12 }],
        });
    });

    it('serves each pellet food its own daily grams, split by the Morning share on its own', () => {
        const pellets = [
            { foodId: 'digestive-care', dailyGrams: 24 },
            { foodId: 'dental-care', dailyGrams: 7 },
        ];

        expect(ration(catA({ pellets }), CATALOG)).toMatchObject({
            pellets: [
                { food: { id: 'digestive-care' }, dailyGrams: 24, morningGrams: 14, eveningGrams: 10 },
                { food: { id: 'dental-care' }, dailyGrams: 7, morningGrams: 4, eveningGrams: 3 },
            ],
        });
    });

    it('rounds a half gram up in the morning, so that the two Meals add up to the daily grams', () => {
        const pellets = [{ foodId: 'digestive-care', dailyGrams: 25 }];

        expect(ration(catA({ morningShare: 50, pellets }), CATALOG)).toMatchObject({
            pellets: [{ dailyGrams: 25, morningGrams: 13, eveningGrams: 12 }],
        });
    });

    it('keeps the daily grams of the Pellets whatever the Cans', () => {
        const wetFoods = [{ foodId: 'digestive-care-loaf', morningQuarterCans: 8, eveningQuarterCans: 12 }];

        expect(ration(catA({ wetFoods }), CATALOG)).toMatchObject({ pellets: [{ dailyGrams: 30 }] });
    });

    it('serves a Wet food whose guide is organised by Activity level, whatever column is stored', () => {
        const wetFoods = [
            { foodId: 'digestive-care-loaf', column: 'Weight Loss', morningQuarterCans: 0, eveningQuarterCans: 2 },
        ];

        expect(ration(catA({ wetFoods }), CATALOG)).toMatchObject({ kind: 'served' });
    });

    it('serves a Wet food whose guide is by named columns even with no column chosen', () => {
        const named = aFood({ id: 'named-can', kind: 'wet', guide: { columns: ['Weight Loss'], rows: [] } });
        const wetFoods = [{ foodId: 'named-can', morningQuarterCans: 0, eveningQuarterCans: 2 }];

        expect(ration(catA({ wetFoods }), [...CATALOG, named])).toMatchObject({ kind: 'served' });
    });

    it('serves a Wet food whose guide is by named columns when the chosen column is not one of them', () => {
        const named = aFood({ id: 'named-can', kind: 'wet', guide: { columns: ['Weight Loss'], rows: [] } });
        const wetFoods = [{ foodId: 'named-can', column: 'Senior', morningQuarterCans: 0, eveningQuarterCans: 2 }];

        expect(ration(catA({ wetFoods }), [...CATALOG, named])).toMatchObject({ kind: 'served' });
    });

    it('gives each Wet food with its quarter-Cans at each Meal', () => {
        expect(ration(catA(), CATALOG)).toMatchObject({
            wetFoods: [{ food: { id: 'digestive-care-loaf' }, morningQuarterCans: 0, eveningQuarterCans: 2 }],
        });
    });

    it('reports a Cat with no food', () => {
        expect(ration(aCat({ pellets: [], wetFoods: [] }), CATALOG)).toEqual({ kind: 'no-food' });
    });

    it('serves Pellets whose guide is not organised by Activity level', () => {
        const namedPellets = aFood({
            id: 'named-pellets',
            guide: { columns: ['Weight Loss'], rows: [{ lb: 11, grams: { 'Weight Loss': 50 } }] },
        });
        const cat = catA({ pellets: [{ foodId: 'named-pellets', dailyGrams: 30 }] });

        expect(ration(cat, [...CATALOG, namedPellets])).toMatchObject({ pellets: [{ dailyGrams: 30 }] });
    });

    it('refuses, naming the food, a food the Food catalog holds as another kind', () => {
        const pelletsAsWet = catA({
            wetFoods: [{ foodId: 'digestive-care', morningQuarterCans: 2, eveningQuarterCans: 0 }],
        });

        expectRefusalNaming(/Digestive Care/, () => ration(pelletsAsWet, CATALOG));
    });
});
