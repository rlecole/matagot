import { describe, expect, it } from 'vitest';
import type { Cat } from './cat';
import { parseFoodCatalog } from './foodCatalog';
import shippedCatalog from './foodCatalogFile.json';
import type { FormerCat } from './formerCat';
import { aCat } from './mocks/aCat';
import { aFormerCat } from './mocks/aFormerCat';
import { aSettingsFile } from './mocks/aSettingsFile';
import { savedSettingsOf } from './savedSettings';
import type { ReadSettingsFile, StoredSettings } from './settingsFile';

const CAT_A = aCat({
    id: 'cat-a',
    measuredWeightLb: 10.4,
    calorieTarget: 205,
    pellets: [{ foodId: 'digestive-care', dailyGrams: 21 }],
});
const CAT_B = aCat({
    id: 'cat-b',
    wetFoods: [{ foodId: 'satiety-support', column: 'loss', morningQuarterCans: 0, eveningQuarterCans: 4 }],
});

const CATALOG = parseFoodCatalog(shippedCatalog);

// Cat A and Cat B of the spec's worked cases, as the format before daily grams holds them.
const WORKED_CAT_A = aFormerCat({
    id: 'cat-a',
    referenceWeightLb: 11,
    portionSize: 80,
    morningShare: 60,
    pellets: [{ foodId: 'digestive-care', share: 100 }],
    wetFoods: [{ foodId: 'digestive-care-loaf', morningQuarterCans: 0, eveningQuarterCans: 2 }],
});
const WORKED_CAT_B = aFormerCat({
    id: 'cat-b',
    referenceWeightLb: 13,
    portionSize: 108,
    morningShare: 60,
    name: 'Cat B',
    measuredWeightLb: 12.8,
    pellets: [{ foodId: 'appetite-control-care', share: 100 }],
    wetFoods: [
        {
            foodId: 'satiety-support',
            column: 'Post Weight-loss Maintenance',
            morningQuarterCans: 0,
            eveningQuarterCans: 4,
        },
    ],
});

// What the page keeps of a former Cat: everything but its Reference weight, Portion size and Shares.
const inGrams = ({ referenceWeightLb, portionSize, pellets, ...kept }: FormerCat, ...dailyGrams: number[]): Cat => ({
    ...kept,
    pellets: pellets.map(({ foodId }, index) => ({ foodId, dailyGrams: dailyGrams[index] ?? 0 })),
});

const found = (settingsFile: ReadSettingsFile): StoredSettings => ({
    kind: 'found',
    settingsFile,
    revision: 'revision-1',
    isOneOfSeveral: false,
    modifiedAt: new Date('2026-12-01'),
});

describe('savedSettingsOf', () => {
    it('gives the Settings found with the Revision they were read at', () => {
        const settingsFile = aSettingsFile({ cats: [CAT_A] });

        expect(
            savedSettingsOf(
                {
                    kind: 'found',
                    settingsFile,
                    revision: 'revision-1',
                    isOneOfSeveral: true,
                    modifiedAt: new Date('2026-12-01'),
                },
                CATALOG,
            ),
        ).toEqual({ settingsFile, revision: 'revision-1' });
    });

    it('starts from a Settings file with no Cat and no Revision when there is no file', () => {
        expect(savedSettingsOf({ kind: 'none' }, CATALOG)).toEqual({
            settingsFile: { formatVersion: 4, cats: [] },
            revision: undefined,
        });
    });

    it('opens a file of the format before daily grams with the daily grams its Ration gave, keeping the rest', () => {
        const cats = [
            { ...WORKED_CAT_A, calorieTarget: 150 },
            { ...WORKED_CAT_B, calorieTarget: 205 },
        ];

        expect(savedSettingsOf(found({ formatVersion: 2, cats }), CATALOG)).toEqual({
            settingsFile: aSettingsFile({
                cats: [
                    { ...inGrams(WORKED_CAT_A, 30), calorieTarget: 150 },
                    { ...inGrams(WORKED_CAT_B, 52), calorieTarget: 205 },
                ],
            }),
            revision: 'revision-1',
        });
    });

    it("opens a file of the format before Calorie targets with each Cat's Calorie target at its Day's calories", () => {
        const opened = savedSettingsOf(found({ formatVersion: 1, cats: [WORKED_CAT_A, WORKED_CAT_B] }), CATALOG);

        expect(opened.settingsFile).toEqual(
            aSettingsFile({
                cats: [
                    { ...inGrams(WORKED_CAT_A, 30), calorieTarget: 144 },
                    { ...inGrams(WORKED_CAT_B, 52), calorieTarget: 222 },
                ],
            }),
        );
    });

    it('opens a file of the format before the Reference weight went in the current format, keeping every Cat', () => {
        expect(savedSettingsOf(found({ formatVersion: 3, cats: [CAT_A, CAT_B] }), CATALOG).settingsFile).toEqual(
            aSettingsFile({ cats: [CAT_A, CAT_B] }),
        );
    });

    it('opens a Cat of the current format with no Calorie target with none, though it is served', () => {
        const settingsFile = aSettingsFile({ cats: [inGrams(WORKED_CAT_B, 52)] });

        expect(savedSettingsOf(found(settingsFile), CATALOG).settingsFile).toEqual(settingsFile);
    });

    it('opens a former Cat whose Ration cannot be worked out with 0 g of Pellets and no Calorie target', () => {
        const noFood = aFormerCat({ id: 'no-food', pellets: [], wetFoods: [] });
        const unworked = aFormerCat({ id: 'unworked', pellets: [{ foodId: 'gone', share: 100 }] });

        expect(savedSettingsOf(found({ formatVersion: 1, cats: [noFood, unworked] }), CATALOG).settingsFile).toEqual(
            aSettingsFile({ cats: [inGrams(noFood), inGrams(unworked, 0)] }),
        );
    });
});
