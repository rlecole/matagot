import { describe, expect, it } from 'vitest';
import type { Cat } from '@/domain/cat/cat';
import { FoodLeftCatalog } from '@/domain/food/foodLeftCatalog';
import { theShippedCatalog } from '@/domain/mocks/theShippedCatalog';
import { aCat } from '@/domain/mocks/aCat';
import { aFood } from '@/domain/mocks/aFood';
import { aPellets } from '@/domain/mocks/aPellets';
import { daysCaloriesServed } from '@/domain/calories/daysCalories';
import { aWetFood } from '@/domain/mocks/aWetFood';
import { MAINTENANCE, workedCatA, CAT_A_WET_FOOD, workedCatB } from '@/domain/mocks/workedCats';
import { rationOf } from './ration';
import { SERVING_TIMES, type ServingTime } from './servingTime';

const CATALOG = theShippedCatalog();
const satietySupport = (dailyQuarterCans: number, servingTime: ServingTime): Cat['wetFoods'] => [
    aWetFood({ foodId: 'satiety-support', column: MAINTENANCE, dailyQuarterCans, servingTime }),
];

// Each pellet food's grams at each Meal, and each Wet food's quarter-Cans by the day and at the morning Meal.
const meals = (cat: Cat) => {
    const served = rationOf(cat, CATALOG);
    return served.kind === 'served'
        ? {
              pellets: served.pellets.map(({ morningGrams, eveningGrams }) => [morningGrams, eveningGrams]),
              wetFoods: served.wetFoods.map(({ dailyQuarterCans, morningQuarterCans }) => [
                  dailyQuarterCans,
                  morningQuarterCans,
              ]),
          }
        : served;
};

describe('ration, the Morning share of the whole day', () => {
    it('serves Cat A, converted to 45%, 18 g in the morning and 12 g with half a Can in the evening', () => {
        expect(meals(workedCatA())).toEqual({ pellets: [[18, 12]], wetFoods: [[2, 0]] });
    });

    it('serves Cat B, converted to 45%, 30 g in the morning and 22 g with one Can in the evening', () => {
        expect(meals(workedCatB())).toEqual({ pellets: [[30, 22]], wetFoods: [[4, 0]] });
    });

    it('serves Cat A at 60% 24 g in the morning and 6 g with half a Can in the evening', () => {
        expect(meals(workedCatA({ morningShare: 60 }))).toEqual({ pellets: [[24, 6]], wetFoods: [[2, 0]] });
    });

    it('gives every pellet gram to the morning when the Wet food alone outweighs the evening', () => {
        const cat = workedCatA({
            morningShare: 50,
            pellets: [{ foodId: 'digestive-care', dailyGrams: 10 }],
            wetFoods: [aWetFood({ ...CAT_A_WET_FOOD, dailyQuarterCans: 6 })],
        });

        expect(meals(cat)).toEqual({ pellets: [[10, 0]], wetFoods: [[6, 0]] });
    });

    it('gives no pellet gram to the morning when the Wet food alone outweighs the morning', () => {
        const cat = workedCatA({
            morningShare: 50,
            pellets: [{ foodId: 'digestive-care', dailyGrams: 10 }],
            wetFoods: [aWetFood({ ...CAT_A_WET_FOOD, dailyQuarterCans: 6, servingTime: 'morning' })],
        });

        expect(meals(cat)).toEqual({ pellets: [[0, 10]], wetFoods: [[6, 6]] });
    });

    it('serves Cat B 56 g and three quarter-Cans at both Meals: 26 g and half a Can, then 30 g and a quarter', () => {
        const cat = workedCatB({
            morningShare: 50,
            pellets: [{ foodId: 'appetite-control-care', dailyGrams: 56 }],
            wetFoods: satietySupport(3, 'both'),
        });

        expect(meals(cat)).toEqual({ pellets: [[26, 30]], wetFoods: [[3, 2]] });
    });

    it('splits each pellet food by the same part, each to the gram: 15 g and 14 g, then 11 g and 10 g', () => {
        const pellets = [
            { foodId: 'appetite-control-care', dailyGrams: 26 },
            { foodId: 'digestive-care', dailyGrams: 24 },
        ];

        expect(meals(workedCatB({ pellets }))).toEqual({
            pellets: [
                [15, 11],
                [14, 10],
            ],
            wetFoods: [[4, 0]],
        });
    });

    it('splits the Cans of Cat A with no Pellets, one Can at both Meals at 50%, half a Can each', () => {
        const cat = workedCatA({
            morningShare: 50,
            pellets: [],
            wetFoods: [aWetFood({ foodId: 'digestive-care-loaf', dailyQuarterCans: 4, servingTime: 'both' })],
        });

        expect(meals(cat)).toEqual({ pellets: [], wetFoods: [[4, 2]] });
    });

    it('rounds a half gram up in the morning, so that the two Meals add up to the daily grams', () => {
        const cat = workedCatA({
            morningShare: 50,
            pellets: [{ foodId: 'digestive-care', dailyGrams: 25 }],
            wetFoods: [],
        });

        expect(meals(cat)).toEqual({ pellets: [[13, 12]], wetFoods: [] });
    });

    it('rounds an exact half gram up in the morning: 30 g of Appetite Control Care at 45% is 14 g, then 16 g', () => {
        const cat = workedCatB({ pellets: [{ foodId: 'appetite-control-care', dailyGrams: 30 }], wetFoods: [] });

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

        expect(rationOf(cat, catalog)).toMatchObject({ pellets: [{ morningGrams: 15, eveningGrams: 25 }] });
    });

    it('serves Pellets at 0 g as 0 g at each Meal beside the Cans', () => {
        expect(meals(workedCatA({ pellets: [{ foodId: 'digestive-care', dailyGrams: 0 }] }))).toEqual({
            pellets: [[0, 0]],
            wetFoods: [[2, 0]],
        });
    });

    it('keeps the daily grams of the Pellets whatever the Cans', () => {
        const wetFoods = [aWetFood({ ...CAT_A_WET_FOOD, dailyQuarterCans: 20 })];

        expect(rationOf(workedCatA({ wetFoods }), CATALOG)).toMatchObject({ pellets: [{ dailyGrams: 30 }] });
    });
});

describe('ration, the Serving time of each pellet food', () => {
    it('places a pellet food at morning only first: 18 g and 12 g in the morning, then 22 g and one Can', () => {
        const pellets = [
            aPellets({ foodId: 'appetite-control-care', dailyGrams: 40 }),
            aPellets({ foodId: 'digestive-care', dailyGrams: 12, servingTime: 'morning' }),
        ];

        expect(meals(workedCatB({ pellets }))).toEqual({
            pellets: [
                [18, 22],
                [12, 0],
            ],
            wetFoods: [[4, 0]],
        });
    });

    it('counts a pellet food at evening only in the Day: 31 g and 9 g at both Meals, 12 g in the evening', () => {
        const pellets = [
            aPellets({ foodId: 'appetite-control-care', dailyGrams: 40 }),
            aPellets({ foodId: 'digestive-care', dailyGrams: 12, servingTime: 'evening' }),
        ];

        expect(meals(workedCatB({ pellets }))).toEqual({
            pellets: [
                [31, 9],
                [0, 12],
            ],
            wetFoods: [[4, 0]],
        });
    });

    it('gives the morning the pellet foods at both Meals when the foods at a fixed Meal outweigh the evening', () => {
        const pellets = [
            aPellets({ foodId: 'appetite-control-care', dailyGrams: 20 }),
            aPellets({ foodId: 'digestive-care', dailyGrams: 40, servingTime: 'evening' }),
        ];

        expect(meals(workedCatB({ pellets }))).toEqual({
            pellets: [
                [20, 0],
                [0, 40],
            ],
            wetFoods: [[4, 0]],
        });
    });

    it('gives the evening the pellet foods at both Meals when the foods at a fixed Meal outweigh the morning', () => {
        const cat = workedCatB({
            pellets: [
                aPellets({ foodId: 'appetite-control-care', dailyGrams: 26 }),
                aPellets({ foodId: 'digestive-care', dailyGrams: 24, servingTime: 'morning' }),
            ],
            wetFoods: satietySupport(4, 'morning'),
        });

        expect(meals(cat)).toEqual({
            pellets: [
                [0, 26],
                [24, 0],
            ],
            wetFoods: [[4, 4]],
        });
    });

    it("keeps a pellet food's daily grams and the Day's calories whatever its Serving time", () => {
        for (const servingTime of SERVING_TIMES) {
            const cat = workedCatB({
                pellets: [aPellets({ foodId: 'appetite-control-care', dailyGrams: 52, servingTime })],
            });

            expect(rationOf(cat, CATALOG)).toMatchObject({ pellets: [{ dailyGrams: 52 }] });
            expect(daysCaloriesServed(cat, CATALOG)).toBe(222);
        }
    });

    it('serves each food at its own Meal when none is at both: half a Can, then 30 g', () => {
        const cat = workedCatA({
            pellets: [aPellets({ foodId: 'digestive-care', dailyGrams: 30, servingTime: 'evening' })],
            wetFoods: [aWetFood({ ...CAT_A_WET_FOOD, servingTime: 'morning' })],
        });

        expect(meals(cat)).toEqual({ pellets: [[0, 30]], wetFoods: [[2, 2]] });
    });
});

describe('ration', () => {
    it('serves a Wet food whose guide is organised by Activity level, whatever column is stored', () => {
        const wetFoods = [aWetFood({ ...CAT_A_WET_FOOD, column: 'Weight Loss' })];

        expect(rationOf(workedCatA({ wetFoods }), CATALOG)).toMatchObject({ kind: 'served' });
    });

    it('serves a Wet food whose guide is by named columns even with no column chosen', () => {
        const named = aFood({ id: 'named-can', kind: 'wet', guide: { columns: ['Weight Loss'], rows: [] } });
        const wetFoods = [aWetFood({ foodId: 'named-can', dailyQuarterCans: 2 })];

        expect(rationOf(workedCatA({ wetFoods }), [...CATALOG, named])).toMatchObject({ kind: 'served' });
    });

    it('serves a Wet food whose guide is by named columns when the chosen column is not one of them', () => {
        const named = aFood({ id: 'named-can', kind: 'wet', guide: { columns: ['Weight Loss'], rows: [] } });
        const wetFoods = [aWetFood({ foodId: 'named-can', column: 'Senior', dailyQuarterCans: 2 })];

        expect(rationOf(workedCatA({ wetFoods }), [...CATALOG, named])).toMatchObject({ kind: 'served' });
    });

    it('gives each Wet food with its daily quarter-Cans', () => {
        expect(rationOf(workedCatA(), CATALOG)).toMatchObject({
            wetFoods: [{ food: { id: 'digestive-care-loaf' }, dailyQuarterCans: 2 }],
        });
    });

    it('reports a Cat with no food', () => {
        expect(rationOf(aCat({ pellets: [], wetFoods: [] }), CATALOG)).toEqual({ kind: 'no-food' });
    });

    it('serves Pellets whose guide is not organised by Activity level', () => {
        const namedPellets = aFood({
            id: 'named-pellets',
            guide: { columns: ['Weight Loss'], rows: [{ lb: 11, grams: { 'Weight Loss': 50 } }] },
        });
        const cat = workedCatA({ pellets: [{ foodId: 'named-pellets', dailyGrams: 30 }] });

        expect(rationOf(cat, [...CATALOG, namedPellets])).toMatchObject({ pellets: [{ dailyGrams: 30 }] });
    });

    it('gives the food that left the Food catalog instead of a Ration, naming it by its identifier', () => {
        const gone = workedCatA({ pellets: [{ foodId: 'gone-from-the-catalog', dailyGrams: 30 }] });

        expect(rationOf(gone, CATALOG)).toEqual(new FoodLeftCatalog('gone-from-the-catalog'));
    });

    it('names the first Wet food, before any pellet food, when several foods left the Food catalog', () => {
        const allGone = workedCatA({
            pellets: [{ foodId: 'gone-pellets', dailyGrams: 30 }],
            wetFoods: [
                aWetFood({ foodId: 'gone-can', dailyQuarterCans: 2 }),
                aWetFood({ foodId: 'other-gone-can', dailyQuarterCans: 2 }),
            ],
        });

        expect(rationOf(allGone, CATALOG)).toEqual(new FoodLeftCatalog('gone-can'));
    });

    it('names the first Wet food, before any pellet food, when several are held as the other kind', () => {
        const allOfTheOtherKind = workedCatA({
            pellets: [{ foodId: 'digestive-care-loaf', dailyGrams: 30 }],
            wetFoods: [
                aWetFood({ foodId: 'digestive-care', dailyQuarterCans: 2 }),
                aWetFood({ foodId: 'dental-care', dailyQuarterCans: 2 }),
            ],
        });

        expect(rationOf(allOfTheOtherKind, CATALOG)).toEqual(new FoodLeftCatalog('Digestive Care'));
    });

    it('names the first pellet food when several left the Food catalog', () => {
        const pelletsGone = workedCatA({
            pellets: [
                { foodId: 'gone-pellets', dailyGrams: 30 },
                { foodId: 'other-gone-pellets', dailyGrams: 30 },
            ],
        });

        expect(rationOf(pelletsGone, CATALOG)).toEqual(new FoodLeftCatalog('gone-pellets'));
    });

    it('gives a food the Food catalog holds as another kind instead of a Ration, naming it', () => {
        const pelletsAsWet = workedCatA({
            wetFoods: [aWetFood({ foodId: 'digestive-care', dailyQuarterCans: 2 })],
        });

        expect(rationOf(pelletsAsWet, CATALOG)).toEqual(new FoodLeftCatalog('Digestive Care'));
    });
});
