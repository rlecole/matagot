import { describe, expect, it } from 'vitest';
import type { Cat } from './cat';
import { parseFoodCatalog } from './foodCatalog';
import shippedCatalog from './foodCatalogFile.json';
import { aCat } from './mocks/aCat';
import { aFood } from './mocks/aFood';
import { aWetFood } from './mocks/aWetFood';
import { expectRefusalNaming } from './mocks/expectRefusalNaming';
import { ration } from './ration';
import type { ServingTime } from './servingTime';

const CATALOG = parseFoodCatalog(shippedCatalog);
const CAT_A_WET_FOOD = aWetFood({ foodId: 'digestive-care-loaf', dailyQuarterCans: 2, servingTime: 'evening' });
const catA = (fields: Partial<Cat> = {}): Cat =>
    aCat({
        activityLevel: 'low',
        morningShare: 45,
        pellets: [{ foodId: 'digestive-care', dailyGrams: 30 }],
        wetFoods: [CAT_A_WET_FOOD],
        ...fields,
    });
const catB = (fields: Partial<Cat> = {}): Cat =>
    aCat({
        morningShare: 45,
        pellets: [{ foodId: 'appetite-control-care', dailyGrams: 52 }],
        wetFoods: [
            aWetFood({
                foodId: 'satiety-support',
                column: 'Post Weight-loss Maintenance',
                dailyQuarterCans: 4,
                servingTime: 'evening',
            }),
        ],
        ...fields,
    });
const satietySupport = (dailyQuarterCans: number, servingTime: ServingTime): Cat['wetFoods'] => [
    aWetFood({ foodId: 'satiety-support', column: 'Post Weight-loss Maintenance', dailyQuarterCans, servingTime }),
];

// Each pellet food's grams at each Meal, and each Wet food's quarter-Cans at each Meal.
const meals = (cat: Cat) => {
    const served = ration(cat, CATALOG);
    return served.kind === 'served'
        ? {
              pellets: served.pellets.map(({ morningGrams, eveningGrams }) => [morningGrams, eveningGrams]),
              wetFoods: served.wetFoods.map(({ morningQuarterCans, eveningQuarterCans }) => [
                  morningQuarterCans,
                  eveningQuarterCans,
              ]),
          }
        : served;
};

describe('ration, the Morning share of the whole day', () => {
    it('serves Cat A, converted to 45%, 18 g in the morning and 12 g with half a Can in the evening', () => {
        expect(meals(catA())).toEqual({ pellets: [[18, 12]], wetFoods: [[0, 2]] });
    });

    it('serves Cat B, converted to 45%, 30 g in the morning and 22 g with one Can in the evening', () => {
        expect(meals(catB())).toEqual({ pellets: [[30, 22]], wetFoods: [[0, 4]] });
    });

    it('serves Cat A at 60% 24 g in the morning and 6 g with half a Can in the evening', () => {
        expect(meals(catA({ morningShare: 60 }))).toEqual({ pellets: [[24, 6]], wetFoods: [[0, 2]] });
    });

    it('gives every pellet gram to the morning when the Wet food alone outweighs the evening', () => {
        const cat = catA({
            morningShare: 50,
            pellets: [{ foodId: 'digestive-care', dailyGrams: 10 }],
            wetFoods: [aWetFood({ ...CAT_A_WET_FOOD, dailyQuarterCans: 6 })],
        });

        expect(meals(cat)).toEqual({ pellets: [[10, 0]], wetFoods: [[0, 6]] });
    });

    it('gives no pellet gram to the morning when the Wet food alone outweighs the morning', () => {
        const cat = catA({
            morningShare: 50,
            pellets: [{ foodId: 'digestive-care', dailyGrams: 10 }],
            wetFoods: [aWetFood({ ...CAT_A_WET_FOOD, dailyQuarterCans: 6, servingTime: 'morning' })],
        });

        expect(meals(cat)).toEqual({ pellets: [[0, 10]], wetFoods: [[6, 0]] });
    });

    it('serves Cat B 56 g and three quarter-Cans at both Meals: 26 g and half a Can, then 30 g and a quarter', () => {
        const cat = catB({
            morningShare: 50,
            pellets: [{ foodId: 'appetite-control-care', dailyGrams: 56 }],
            wetFoods: satietySupport(3, 'both'),
        });

        expect(meals(cat)).toEqual({ pellets: [[26, 30]], wetFoods: [[2, 1]] });
    });

    it('splits each pellet food by the same part, each to the gram: 15 g and 14 g, then 11 g and 10 g', () => {
        const pellets = [
            { foodId: 'appetite-control-care', dailyGrams: 26 },
            { foodId: 'digestive-care', dailyGrams: 24 },
        ];

        expect(meals(catB({ pellets }))).toEqual({
            pellets: [
                [15, 11],
                [14, 10],
            ],
            wetFoods: [[0, 4]],
        });
    });

    it('splits the Cans of Cat A with no Pellets, one Can at both Meals at 50%, half a Can each', () => {
        const cat = catA({
            morningShare: 50,
            pellets: [],
            wetFoods: [aWetFood({ foodId: 'digestive-care-loaf', dailyQuarterCans: 4, servingTime: 'both' })],
        });

        expect(meals(cat)).toEqual({ pellets: [], wetFoods: [[2, 2]] });
    });

    it('rounds a half gram up in the morning, so that the two Meals add up to the daily grams', () => {
        const cat = catA({ morningShare: 50, pellets: [{ foodId: 'digestive-care', dailyGrams: 25 }], wetFoods: [] });

        expect(meals(cat)).toEqual({ pellets: [[13, 12]], wetFoods: [] });
    });

    it('rounds an exact half gram up in the morning: 30 g of Appetite Control Care at 45% is 14 g, then 16 g', () => {
        const cat = catB({ pellets: [{ foodId: 'appetite-control-care', dailyGrams: 30 }], wetFoods: [] });

        expect(meals(cat)).toEqual({ pellets: [[14, 16]], wetFoods: [] });
    });

    it('adds up the morning Cans of every Wet food before the Pellets make up the difference', () => {
        // One gram of the Pellets and one quarter-Can of each Wet food is one kcal: a day of 50 kcal, 25 in the
        // morning, of which the Cans give 4 + 6.
        const catalog = [
            aFood({ id: 'kcal-a-gram' }),
            aFood({ id: 'first-can', kind: 'wet', canGrams: 4 }),
            aFood({ id: 'second-can', kind: 'wet', canGrams: 4 }),
        ];
        const cat = aCat({
            morningShare: 50,
            pellets: [{ foodId: 'kcal-a-gram', dailyGrams: 40 }],
            wetFoods: [
                aWetFood({ foodId: 'first-can', dailyQuarterCans: 4, servingTime: 'morning' }),
                aWetFood({ foodId: 'second-can', dailyQuarterCans: 6, servingTime: 'morning' }),
            ],
        });

        expect(ration(cat, catalog)).toMatchObject({ pellets: [{ morningGrams: 15, eveningGrams: 25 }] });
    });

    it('serves Pellets at 0 g as 0 g at each Meal beside the Cans', () => {
        expect(meals(catA({ pellets: [{ foodId: 'digestive-care', dailyGrams: 0 }] }))).toEqual({
            pellets: [[0, 0]],
            wetFoods: [[0, 2]],
        });
    });

    it('keeps the daily grams of the Pellets whatever the Cans', () => {
        const wetFoods = [aWetFood({ ...CAT_A_WET_FOOD, dailyQuarterCans: 20 })];

        expect(ration(catA({ wetFoods }), CATALOG)).toMatchObject({ pellets: [{ dailyGrams: 30 }] });
    });
});

describe('ration', () => {
    it('serves a Wet food whose guide is organised by Activity level, whatever column is stored', () => {
        const wetFoods = [aWetFood({ ...CAT_A_WET_FOOD, column: 'Weight Loss' })];

        expect(ration(catA({ wetFoods }), CATALOG)).toMatchObject({ kind: 'served' });
    });

    it('serves a Wet food whose guide is by named columns even with no column chosen', () => {
        const named = aFood({ id: 'named-can', kind: 'wet', guide: { columns: ['Weight Loss'], rows: [] } });
        const wetFoods = [aWetFood({ foodId: 'named-can', dailyQuarterCans: 2 })];

        expect(ration(catA({ wetFoods }), [...CATALOG, named])).toMatchObject({ kind: 'served' });
    });

    it('serves a Wet food whose guide is by named columns when the chosen column is not one of them', () => {
        const named = aFood({ id: 'named-can', kind: 'wet', guide: { columns: ['Weight Loss'], rows: [] } });
        const wetFoods = [aWetFood({ foodId: 'named-can', column: 'Senior', dailyQuarterCans: 2 })];

        expect(ration(catA({ wetFoods }), [...CATALOG, named])).toMatchObject({ kind: 'served' });
    });

    it('gives each Wet food with its daily quarter-Cans', () => {
        expect(ration(catA(), CATALOG)).toMatchObject({
            wetFoods: [{ food: { id: 'digestive-care-loaf' }, dailyQuarterCans: 2 }],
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
            wetFoods: [aWetFood({ foodId: 'digestive-care', dailyQuarterCans: 2 })],
        });

        expectRefusalNaming(/Digestive Care/, () => ration(pelletsAsWet, CATALOG));
    });
});
