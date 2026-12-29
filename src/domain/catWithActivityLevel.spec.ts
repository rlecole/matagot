import { describe, expect, it } from 'vitest';
import { withGuideColumns } from './catWithActivityLevel';
import { parseFoodCatalog } from './foodCatalog';
import shippedCatalog from './foodCatalogFile.json';
import { aCat } from './mocks/aCat';
import { aCatWithActivityLevel } from './mocks/aCatWithActivityLevel';
import { aFood } from './mocks/aFood';
import { aWetFood } from './mocks/aWetFood';
import { MAINTENANCE } from './mocks/workedCats';
import { aPellets } from './mocks/aPellets';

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
            aPellets({ foodId: 'appetite-control-care', column: 'low', dailyGrams: 52 }),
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

        expect(pellets).toEqual([aPellets({ foodId: 'named-pellets', column: 'Weight Loss', dailyGrams: 20 })]);
        expect(wetFoods).toEqual([aWetFood({ foodId: 'satiety-support', column: 'Weight Loss' })]);
    });

    it('gives no column to a food with no Feeding guide, and leaves a food gone from the Food catalog as it is', () => {
        const cat = aCatWithActivityLevel({
            pellets: [{ foodId: 'no-guide', column: 'low', dailyGrams: 20 }],
            wetFoods: [aWetFood({ foodId: 'gone', column: 'Weight Loss' })],
        });

        const { pellets, wetFoods } = withGuideColumns(cat, CATALOG);

        expect(pellets).toStrictEqual([aPellets({ foodId: 'no-guide', dailyGrams: 20 })]);
        expect(wetFoods).toEqual([aWetFood({ foodId: 'gone', column: 'Weight Loss' })]);
    });
});
