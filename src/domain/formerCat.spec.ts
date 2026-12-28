import { describe, expect, it } from 'vitest';
import { parseFoodCatalog } from './foodCatalog';
import shippedCatalog from './foodCatalogFile.json';
import { type FormerCat, formerDailyGrams } from './formerCat';
import { aFood } from './mocks/aFood';
import { aFormerCat } from './mocks/aFormerCat';

const CATALOG = parseFoodCatalog(shippedCatalog);
const PROGRAM_60 = aFood({ id: 'program-60', guide: { columns: 'activity', rows: [{ lb: 13, grams: { low: 60 } }] } });
const WET_85 = aFood({
    id: 'wet-85',
    kind: 'wet',
    canGrams: 85,
    guide: { columns: 'activity', rows: [{ lb: 11, grams: { low: 85 } }] },
});

const formerCatA = (fields: Partial<FormerCat> = {}): FormerCat =>
    aFormerCat({
        referenceWeightLb: 11,
        activityLevel: 'low',
        portionSize: 80,
        morningShare: 60,
        pellets: [{ foodId: 'digestive-care', share: 100 }],
        wetFoods: [{ foodId: 'digestive-care-loaf', morningQuarterCans: 0, eveningQuarterCans: 2 }],
        ...fields,
    });

const formerCatB = (fields: Partial<FormerCat> = {}): FormerCat =>
    aFormerCat({
        referenceWeightLb: 13,
        activityLevel: 'low',
        portionSize: 108,
        morningShare: 60,
        pellets: [{ foodId: 'appetite-control-care', share: 100 }],
        wetFoods: [
            {
                foodId: 'satiety-support',
                column: 'Post Weight-loss Maintenance',
                morningQuarterCans: 0,
                eveningQuarterCans: 4,
            },
        ],
        ...fields,
    });

describe('formerDailyGrams', () => {
    it("gives Cat A's Digestive Care the 30 g a day its former Ration gave", () => {
        expect(formerDailyGrams(formerCatA(), CATALOG)).toEqual([{ foodId: 'digestive-care', dailyGrams: 30 }]);
    });

    it("gives Cat B's Appetite Control Care the 52 g a day its former Ration gave", () => {
        expect(formerDailyGrams(formerCatB(), CATALOG)).toEqual([{ foodId: 'appetite-control-care', dailyGrams: 52 }]);
    });

    it('takes the Cans out of the Portion size first: Cat A with one and a half Cans had 10 g', () => {
        const wetFoods = [{ foodId: 'digestive-care-loaf', morningQuarterCans: 2, eveningQuarterCans: 4 }];

        expect(formerDailyGrams(formerCatA({ wetFoods }), CATALOG)).toEqual([
            { foodId: 'digestive-care', dailyGrams: 10 },
        ]);
    });

    it('counts the Cans of every Wet food in the wet part of the day', () => {
        const wetFoods = [
            { foodId: 'digestive-care-loaf', morningQuarterCans: 0, eveningQuarterCans: 2 },
            { foodId: 'wet-85', morningQuarterCans: 1, eveningQuarterCans: 0 },
        ];

        // 50 x (0.80 - 42.5/215 - 21.25/85) = 17.6
        expect(formerDailyGrams(formerCatA({ wetFoods }), [...CATALOG, WET_85])).toEqual([
            { foodId: 'digestive-care', dailyGrams: 18 },
        ]);
    });

    it('reads a Wet food by Activity level when its guide is organised by it, whatever column is stored', () => {
        const wetFoods = [
            { foodId: 'digestive-care-loaf', column: 'Weight Loss', morningQuarterCans: 0, eveningQuarterCans: 2 },
        ];

        expect(formerDailyGrams(formerCatA({ wetFoods }), CATALOG)).toEqual([
            { foodId: 'digestive-care', dailyGrams: 30 },
        ]);
    });

    it('gives each pellet food its own grams, from its own Program and Share', () => {
        const pellets = [
            { foodId: 'appetite-control-care', share: 50 },
            { foodId: 'program-60', share: 50 },
        ];

        expect(formerDailyGrams(formerCatB({ pellets }), [...CATALOG, PROGRAM_60])).toEqual([
            { foodId: 'appetite-control-care', dailyGrams: 26 },
            { foodId: 'program-60', dailyGrams: 24 },
        ]);
    });

    it('gives 0 g when the Wet food alone was above the Portion size', () => {
        const wetFoods = [{ foodId: 'digestive-care-loaf', morningQuarterCans: 8, eveningQuarterCans: 12 }];

        expect(formerDailyGrams(formerCatA({ wetFoods }), CATALOG)).toEqual([
            { foodId: 'digestive-care', dailyGrams: 0 },
        ]);
    });

    it.each([
        { case: 'has left the Food catalog', foodId: 'gone-from-the-catalog', column: undefined },
        { case: 'has no row at its Reference weight', foodId: 'twelve-only', column: undefined },
        { case: 'has no figure in its column', foodId: 'satiety-support', column: 'Senior Care' },
        { case: 'has no column chosen', foodId: 'satiety-support', column: undefined },
        { case: 'has no Feeding guide', foodId: 'no-guide', column: undefined },
    ])('gives every pellet food 0 g when one of the foods $case', ({ foodId, column }) => {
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

        expect(formerDailyGrams(formerCatA({ wetFoods }), catalog)).toEqual([
            { foodId: 'digestive-care', dailyGrams: 0 },
        ]);
    });
});
