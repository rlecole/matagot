import { describe, expect, it } from 'vitest';
import type { Cat } from './cat';
import type { CatWithMealCans } from './catWithMealCans';
import { parseFoodCatalog } from './foodCatalog';
import shippedCatalog from './foodCatalogFile.json';
import type { FormerCat } from './formerCat';
import { aCat } from './mocks/aCat';
import { aCatWithMealCans } from './mocks/aCatWithMealCans';
import { aFormerCat } from './mocks/aFormerCat';
import { aSettingsFile } from './mocks/aSettingsFile';
import { aWetFood } from './mocks/aWetFood';
import { ration } from './ration';
import { savedSettingsOf } from './savedSettings';
import type { ReadSettingsFile, StoredSettings } from './settingsFile';

const CAT_A = aCat({
    id: 'cat-a',
    measuredWeightLb: 10.4,
    calorieTarget: 205,
    pellets: [{ foodId: 'digestive-care', dailyGrams: 21 }],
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

// The Wet food of Cat A and Cat B, half a Can and one Can in the evening, by the day.
const CAT_A_WET_FOOD = aWetFood({ foodId: 'digestive-care-loaf', dailyQuarterCans: 2, servingTime: 'evening' });
const CAT_B_WET_FOOD = aWetFood({
    foodId: 'satiety-support',
    column: 'Post Weight-loss Maintenance',
    dailyQuarterCans: 4,
    servingTime: 'evening',
});

// What the page keeps of a former Cat: everything but its Reference weight, Portion size and Shares, and its Cans by
// the day.
const inGrams = (
    { referenceWeightLb, portionSize, pellets, wetFoods, ...kept }: FormerCat,
    converted: Pick<Cat, 'morningShare' | 'wetFoods'>,
    ...dailyGrams: number[]
): Cat => ({
    ...kept,
    ...converted,
    pellets: pellets.map(({ foodId }, index) => ({ foodId, dailyGrams: dailyGrams[index] ?? 0 })),
});
const CONVERTED_CAT_A = { morningShare: 45, wetFoods: [CAT_A_WET_FOOD] };
const CONVERTED_CAT_B = { morningShare: 45, wetFoods: [CAT_B_WET_FOOD] };
const NO_WET_FOOD = { morningShare: 50, wetFoods: [] };

// Cat A and Cat B as the format before Serving times holds them.
const MEAL_CANS_CAT_A: CatWithMealCans = aCatWithMealCans({
    id: 'cat-a',
    morningShare: 60,
    calorieTarget: 144,
    pellets: [{ foodId: 'digestive-care', dailyGrams: 30 }],
    wetFoods: [{ foodId: 'digestive-care-loaf', morningQuarterCans: 0, eveningQuarterCans: 2 }],
});
const MEAL_CANS_CAT_B: CatWithMealCans = aCatWithMealCans({
    id: 'cat-b',
    name: 'Cat B',
    morningShare: 60,
    calorieTarget: 222,
    pellets: [{ foodId: 'appetite-control-care', dailyGrams: 52 }],
    wetFoods: [
        {
            foodId: 'satiety-support',
            column: 'Post Weight-loss Maintenance',
            morningQuarterCans: 0,
            eveningQuarterCans: 4,
        },
    ],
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
            settingsFile: { formatVersion: 5, cats: [] },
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
                    { ...inGrams(WORKED_CAT_A, CONVERTED_CAT_A, 30), calorieTarget: 150 },
                    { ...inGrams(WORKED_CAT_B, CONVERTED_CAT_B, 52), calorieTarget: 205 },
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
                    { ...inGrams(WORKED_CAT_A, CONVERTED_CAT_A, 30), calorieTarget: 144 },
                    { ...inGrams(WORKED_CAT_B, CONVERTED_CAT_B, 52), calorieTarget: 222 },
                ],
            }),
        );
    });

    it('opens a file of the format before Serving times with Cans by the day and a whole-day share', () => {
        const opened = savedSettingsOf(found({ formatVersion: 4, cats: [MEAL_CANS_CAT_A, MEAL_CANS_CAT_B] }), CATALOG);

        expect(opened.settingsFile).toEqual(
            aSettingsFile({
                cats: [
                    { ...MEAL_CANS_CAT_A, ...CONVERTED_CAT_A },
                    { ...MEAL_CANS_CAT_B, ...CONVERTED_CAT_B },
                ],
            }),
        );
    });

    it("moves Cat B's Meals by one gram, 31 g and 21 g becoming 30 g and 22 g, its daily grams unchanged", () => {
        const [catB] = savedSettingsOf(found({ formatVersion: 4, cats: [MEAL_CANS_CAT_B] }), CATALOG).settingsFile.cats;

        expect(catB && ration(catB, CATALOG)).toMatchObject({
            pellets: [{ dailyGrams: 52, morningGrams: 30, eveningGrams: 22 }],
        });
    });

    it('opens a file of the format before the Reference weight went in the current format, keeping every Cat', () => {
        expect(savedSettingsOf(found({ formatVersion: 3, cats: [MEAL_CANS_CAT_A] }), CATALOG).settingsFile).toEqual(
            aSettingsFile({ cats: [{ ...MEAL_CANS_CAT_A, ...CONVERTED_CAT_A }] }),
        );
    });

    it('opens a Cat of the current format with no Calorie target with none, though it is served', () => {
        const settingsFile = aSettingsFile({ cats: [inGrams(WORKED_CAT_B, CONVERTED_CAT_B, 52)] });

        expect(savedSettingsOf(found(settingsFile), CATALOG).settingsFile).toEqual(settingsFile);
    });

    it('opens a former Cat whose Ration cannot be worked out with 0 g of Pellets and no Calorie target', () => {
        const noFood = aFormerCat({ id: 'no-food', pellets: [], wetFoods: [] });
        const unworked = aFormerCat({ id: 'unworked', pellets: [{ foodId: 'gone', share: 100 }] });

        expect(savedSettingsOf(found({ formatVersion: 1, cats: [noFood, unworked] }), CATALOG).settingsFile).toEqual(
            aSettingsFile({ cats: [inGrams(noFood, NO_WET_FOOD), inGrams(unworked, NO_WET_FOOD, 0)] }),
        );
    });

    it('opens a former Cat served no calories with no Calorie target, so its next Save can be read', () => {
        const offTheRows = aFormerCat({ referenceWeightLb: 11.5, pellets: [{ foodId: 'digestive-care', share: 100 }] });

        const [cat] = savedSettingsOf(found({ formatVersion: 1, cats: [offTheRows] }), CATALOG).settingsFile.cats;

        expect(cat).toEqual(inGrams(offTheRows, NO_WET_FOOD, 0));
    });
});
