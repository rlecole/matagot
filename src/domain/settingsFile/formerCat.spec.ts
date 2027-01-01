import { describe, expect, it } from 'vitest';
import { theShippedCatalog } from '@/domain/mocks/theShippedCatalog';
import { aFood } from '@/domain/mocks/aFood';
import { workedFormerCatA, workedFormerCatB } from '@/domain/mocks/workedCats';
import { aPellets } from '@/domain/mocks/aPellets';
import { formerDailyGrams } from './formerCat';

const CATALOG = theShippedCatalog();
const FIGURE_60 = aFood({ id: 'figure-60', guide: { columns: 'activity', rows: [{ lb: 13, grams: { low: 60 } }] } });
const WET_85 = aFood({
    id: 'wet-85',
    kind: 'wet',
    canGrams: 85,
    guide: { columns: 'activity', rows: [{ lb: 11, grams: { low: 85 } }] },
});

describe('formerDailyGrams', () => {
    it("gives Cat A's Digestive Care the 30 g a day its former Ration gave", () => {
        expect(formerDailyGrams(workedFormerCatA(), CATALOG)).toEqual([
            aPellets({ foodId: 'digestive-care', dailyGrams: 30 }),
        ]);
    });

    it("gives Cat B's Appetite Control Care the 52 g a day its former Ration gave", () => {
        expect(formerDailyGrams(workedFormerCatB(), CATALOG)).toEqual([
            aPellets({ foodId: 'appetite-control-care', dailyGrams: 52 }),
        ]);
    });

    it('takes the Cans out of the Portion size first: Cat A with one and a half Cans had 10 g', () => {
        const wetFoods = [{ foodId: 'digestive-care-loaf', morningQuarterCans: 2, eveningQuarterCans: 4 }];

        expect(formerDailyGrams(workedFormerCatA({ wetFoods }), CATALOG)).toEqual([
            aPellets({ foodId: 'digestive-care', dailyGrams: 10 }),
        ]);
    });

    it('counts the Cans of every Wet food in the wet part of the day', () => {
        const wetFoods = [
            { foodId: 'digestive-care-loaf', morningQuarterCans: 0, eveningQuarterCans: 2 },
            { foodId: 'wet-85', morningQuarterCans: 1, eveningQuarterCans: 0 },
        ];

        // 50 x (0.80 - 42.5/215 - 21.25/85) = 17.6
        expect(formerDailyGrams(workedFormerCatA({ wetFoods }), [...CATALOG, WET_85])).toEqual([
            aPellets({ foodId: 'digestive-care', dailyGrams: 18 }),
        ]);
    });

    it('reads a Wet food by Activity level when its guide is organised by it, whatever column is stored', () => {
        const wetFoods = [
            { foodId: 'digestive-care-loaf', column: 'Weight Loss', morningQuarterCans: 0, eveningQuarterCans: 2 },
        ];

        expect(formerDailyGrams(workedFormerCatA({ wetFoods }), CATALOG)).toEqual([
            aPellets({ foodId: 'digestive-care', dailyGrams: 30 }),
        ]);
    });

    it('gives each pellet food its own grams, from its own figure and Share', () => {
        const pellets = [
            { foodId: 'appetite-control-care', share: 50 },
            { foodId: 'figure-60', share: 50 },
        ];

        expect(formerDailyGrams(workedFormerCatB({ pellets }), [...CATALOG, FIGURE_60])).toEqual([
            aPellets({ foodId: 'appetite-control-care', dailyGrams: 26 }),
            aPellets({ foodId: 'figure-60', dailyGrams: 24 }),
        ]);
    });

    it('gives 0 g when the Wet food alone was above the Portion size', () => {
        const wetFoods = [{ foodId: 'digestive-care-loaf', morningQuarterCans: 8, eveningQuarterCans: 12 }];

        expect(formerDailyGrams(workedFormerCatA({ wetFoods }), CATALOG)).toEqual([
            aPellets({ foodId: 'digestive-care', dailyGrams: 0 }),
        ]);
    });

    it.each([
        { case: 'has left the Food catalog', foodId: 'gone-from-the-catalog', column: undefined },
        { case: 'is Pellets listed as a Wet food', foodId: 'appetite-control-care', column: undefined },
        { case: 'has no row at its Reference weight', foodId: 'twelve-only', column: undefined },
        { case: 'has no figure in its column', foodId: 'satiety-support', column: 'Senior Care' },
        { case: 'has no column chosen', foodId: 'satiety-support', column: undefined },
        { case: 'has no Feeding guide', foodId: 'no-guide', column: undefined },
    ])('gives no daily grams when one of the foods $case', ({ foodId, column }) => {
        const catalog = [
            ...CATALOG,
            aFood({
                id: 'twelve-only',
                kind: 'wet',
                guide: { columns: 'activity', rows: [{ lb: 12, grams: { low: 9 } }] },
            }),
            aFood({ id: 'no-guide', kind: 'wet', guide: undefined }),
        ];
        const wetFoods = [{ foodId, ...(column && { column }), morningQuarterCans: 0, eveningQuarterCans: 2 }];

        expect(formerDailyGrams(workedFormerCatA({ wetFoods }), catalog)).toBeUndefined();
    });

    it('gives no daily grams when a Wet food is listed as Pellets', () => {
        const wetFigure60 = aFood({
            id: 'wet-figure-60',
            kind: 'wet',
            guide: { columns: 'activity', rows: [{ lb: 13, grams: { low: 60 } }] },
        });
        const pellets = [{ foodId: 'wet-figure-60', share: 100 }];

        expect(formerDailyGrams(workedFormerCatB({ pellets }), [...CATALOG, wetFigure60])).toBeUndefined();
    });
});
