import { describe, expect, it } from 'vitest';
import { chooseColumn, withGuideColumns } from './guideColumns';
import { parseFoodCatalog } from './foodCatalog';
import shippedCatalog from './foodCatalogFile.json';
import { aCat } from './mocks/aCat';
import { aCatWithActivityLevel } from './mocks/aCatWithActivityLevel';
import { aFood } from './mocks/aFood';
import { aWetFood } from './mocks/aWetFood';
import { MAINTENANCE } from './mocks/workedCats';

const CATALOG = [
    ...parseFoodCatalog(shippedCatalog),
    aFood({ id: 'no-guide', guide: undefined }),
    aFood({
        id: 'named-pellets',
        guide: { columns: ['Weight Loss'], rows: [{ lb: 11, grams: { 'Weight Loss': 40 } }] },
    }),
];

describe('withGuideColumns', () => {
    it("gives a food whose guide is by activity the Cat's Activity level when its guide gives it on every row", () => {
        const cat = aCatWithActivityLevel({
            activityLevel: 'normal',
            pellets: [{ foodId: 'digestive-care', dailyGrams: 30 }],
            wetFoods: [aWetFood({ foodId: 'digestive-care-loaf', column: 'Weight Loss' })],
        });

        expect(withGuideColumns(cat, CATALOG)).toEqual(
            aCat({
                pellets: [{ foodId: 'digestive-care', column: 'normal', dailyGrams: 30 }],
                wetFoods: [aWetFood({ foodId: 'digestive-care-loaf', column: 'normal' })],
            }),
        );
    });

    it('gives a food whose guide is by activity the first column of its guide when it lacks the Activity level', () => {
        // The shipped guides by activity give low and normal only.
        const cat = aCatWithActivityLevel({
            activityLevel: 'high',
            pellets: [{ foodId: 'appetite-control-care', dailyGrams: 52 }],
        });

        expect(withGuideColumns(cat, CATALOG).pellets).toEqual([
            { foodId: 'appetite-control-care', column: 'low', dailyGrams: 52 },
        ]);
    });

    it('keeps the column each Wet food had', () => {
        const cat = aCatWithActivityLevel({
            activityLevel: 'high',
            wetFoods: [aWetFood({ foodId: 'satiety-support', column: MAINTENANCE })],
        });

        expect(withGuideColumns(cat, CATALOG).wetFoods).toEqual([
            aWetFood({ foodId: 'satiety-support', column: MAINTENANCE }),
        ]);
    });

    it('gives the first column of its guide to a food whose guide names its columns and that had none it gives', () => {
        const cat = aCatWithActivityLevel({
            pellets: [{ foodId: 'named-pellets', dailyGrams: 20 }],
            wetFoods: [aWetFood({ foodId: 'satiety-support', column: 'Senior Care' })],
        });

        const { pellets, wetFoods } = withGuideColumns(cat, CATALOG);

        expect(pellets).toEqual([{ foodId: 'named-pellets', column: 'Weight Loss', dailyGrams: 20 }]);
        expect(wetFoods).toEqual([aWetFood({ foodId: 'satiety-support', column: 'Weight Loss' })]);
    });

    it('gives no column to a food with no Feeding guide, and leaves a food gone from the Food catalog as it is', () => {
        const cat = aCatWithActivityLevel({
            pellets: [{ foodId: 'no-guide', column: 'low', dailyGrams: 20 }],
            wetFoods: [aWetFood({ foodId: 'gone', column: 'Weight Loss' })],
        });

        const { pellets, wetFoods } = withGuideColumns(cat, CATALOG);

        expect(pellets).toStrictEqual([{ foodId: 'no-guide', dailyGrams: 20 }]);
        expect(wetFoods).toEqual([aWetFood({ foodId: 'gone', column: 'Weight Loss' })]);
    });
});

describe('chooseColumn', () => {
    const cat = aCat({
        pellets: [
            { foodId: 'digestive-care', column: 'low', dailyGrams: 30 },
            { foodId: 'appetite-control-care', column: 'low', dailyGrams: 20 },
        ],
        wetFoods: [aWetFood({ foodId: 'satiety-support', column: MAINTENANCE, dailyQuarterCans: 4 })],
    });

    it('sets the column of one pellet food, the other foods unchanged', () => {
        expect(chooseColumn(cat, CATALOG, 'appetite-control-care', 'normal')).toEqual({
            ...cat,
            pellets: [
                { foodId: 'digestive-care', column: 'low', dailyGrams: 30 },
                { foodId: 'appetite-control-care', column: 'normal', dailyGrams: 20 },
            ],
        });
    });

    it('sets the column of one Wet food, its Cans and the other foods unchanged', () => {
        expect(chooseColumn(cat, CATALOG, 'satiety-support', 'Weight Loss')).toEqual({
            ...cat,
            wetFoods: [aWetFood({ foodId: 'satiety-support', column: 'Weight Loss', dailyQuarterCans: 4 })],
        });
    });

    it("refuses a column the food's guide does not give on every row, and a food gone from the Food catalog", () => {
        // The shipped guides by activity give no high column.
        expect(chooseColumn(cat, CATALOG, 'digestive-care', 'high')).toBeUndefined();
        expect(chooseColumn(cat, CATALOG, 'satiety-support', 'normal')).toBeUndefined();
        expect(chooseColumn(cat, CATALOG, 'gone', 'low')).toBeUndefined();
    });
});
