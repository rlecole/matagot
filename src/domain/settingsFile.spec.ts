import { describe, expect, it } from 'vitest';
import type { Cat } from './cat';
import { DomainError } from './domainError';
import type { FormerCat } from './formerCat';
import { aCat } from './mocks/aCat';
import { aFormerCat } from './mocks/aFormerCat';
import { aSettingsFile } from './mocks/aSettingsFile';
import { parseFoodCatalog } from './foodCatalog';
import shippedCatalog from './foodCatalogFile.json';
import {
    addCat,
    changeCat,
    parseSettingsFile,
    removeCat,
    savedSettingsOf,
    type ReadSettingsFile,
    type StoredSettings,
    unusedCatId,
} from './settingsFile';

const CAT_A = aCat({
    id: 'cat-a',
    name: 'Cat A',
    referenceWeightLb: 11,
    measuredWeightLb: 10.4,
    activityLevel: 'normal',
    morningShare: 40,
    calorieTarget: 205,
    pellets: [
        { foodId: 'digestive-care', dailyGrams: 21 },
        { foodId: 'appetite-control-care', dailyGrams: 9 },
    ],
    wetFoods: [{ foodId: 'digestive-care-loaf', morningQuarterCans: 2, eveningQuarterCans: 1 }],
});
const CAT_B = aCat({
    id: 'cat-b',
    name: 'Cat B',
    wetFoods: [{ foodId: 'weight-loss-loaf', column: 'loss', morningQuarterCans: 0, eveningQuarterCans: 4 }],
});

const RAW_PELLETS = { foodId: 'digestive-care', dailyGrams: 30 };
const RAW_WET_FOOD = { foodId: 'digestive-care-loaf', morningQuarterCans: 2, eveningQuarterCans: 1 };

const fileWithCat = (fields: Record<string, unknown>): unknown => ({
    formatVersion: 3,
    cats: [{ ...CAT_A, ...fields }],
});

// A Cat of the format before daily grams, its Pellets set by a Portion size and Shares.
const FORMER_CAT_A = aFormerCat({
    ...CAT_A,
    portionSize: 90,
    pellets: [
        { foodId: 'digestive-care', share: 70 },
        { foodId: 'appetite-control-care', share: 30 },
    ],
});
const RAW_SHARE = { foodId: 'digestive-care', share: 100 };

const fileWithFormerCat = (fields: Record<string, unknown>): unknown => ({
    formatVersion: 2,
    cats: [{ ...FORMER_CAT_A, ...fields }],
});

const expectUnreadable = (raw: unknown): void => {
    let failure: unknown;
    try {
        parseSettingsFile(raw);
    } catch (error: unknown) {
        failure = error;
    }
    expect(failure).toBeInstanceOf(DomainError);
    expect(failure).toHaveProperty('kind', 'invalid');
};

describe('parseSettingsFile', () => {
    it('reads the Settings of every Cat, in their order, from the parsed JSON of the file', () => {
        const settingsFile = aSettingsFile({ cats: [CAT_A, CAT_B] });

        expect(parseSettingsFile(JSON.parse(JSON.stringify(settingsFile)))).toEqual(settingsFile);
    });

    it.each([
        ['a file that is not an object', ['not', 'an', 'object']],
        ['another format version', { formatVersion: 4, cats: [] }],
        ['Cats that are not a list', { formatVersion: 3, cats: {} }],
        ['a Cat that is not an object', { formatVersion: 3, cats: ['Cat A'] }],
        ["a list holding a Cat's fields as a Cat", { formatVersion: 3, cats: [Object.assign([], CAT_A)] }],
        [
            'two Cats with the same identifier',
            { formatVersion: 3, cats: [CAT_A, aCat({ id: CAT_A.id, name: 'Cat B' })] },
        ],
        ['a Calorie target that is not a number', fileWithCat({ calorieTarget: '205' })],
        ['a Cat with no identifier', fileWithCat({ id: undefined })],
        ['a name that is not text', fileWithCat({ name: 7 })],
        ['a Reference weight that is not a number', fileWithCat({ referenceWeightLb: '11' })],
        ['a Measured weight that is not a number', fileWithCat({ measuredWeightLb: '10.4' })],
        ['an unknown Activity level', fileWithCat({ activityLevel: 'medium' })],
        ['no Morning share', fileWithCat({ morningShare: undefined })],
        ['Pellets that are not a list', fileWithCat({ pellets: 'digestive-care' })],
        ['Pellets that are not an object', fileWithCat({ pellets: ['digestive-care'] })],
        ['Pellets with no food identifier', fileWithCat({ pellets: [{ ...RAW_PELLETS, foodId: undefined }] })],
        ['daily grams that are not a number', fileWithCat({ pellets: [{ ...RAW_PELLETS, dailyGrams: '30' }] })],
        ['Pellets with no daily grams, as a Share', fileWithCat({ pellets: [RAW_SHARE] })],
        ['no Wet foods', fileWithCat({ wetFoods: undefined })],
        ['a Wet food that is not an object', fileWithCat({ wetFoods: [3] })],
        ['a Wet food with no food identifier', fileWithCat({ wetFoods: [{ ...RAW_WET_FOOD, foodId: 4 }] })],
        ['a guide column that is not text', fileWithCat({ wetFoods: [{ ...RAW_WET_FOOD, column: 2 }] })],
        [
            'morning Cans that are not a number',
            fileWithCat({ wetFoods: [{ ...RAW_WET_FOOD, morningQuarterCans: '2' }] }),
        ],
        ['no evening Cans', fileWithCat({ wetFoods: [{ ...RAW_WET_FOOD, eveningQuarterCans: undefined }] })],
    ])('refuses %s as unreadable', (_case, raw) => {
        expectUnreadable(raw);
    });

    it.each([
        ['a Measured weight with more than one decimal', fileWithCat({ measuredWeightLb: 10.45 })],
        ['a Measured weight of 0', fileWithCat({ measuredWeightLb: 0 })],
        ['a Measured weight below 0', fileWithCat({ measuredWeightLb: -10.4 })],
        ['a Calorie target that is not whole kcal', fileWithCat({ calorieTarget: 205.5 })],
        ['a Calorie target of 0 kcal', fileWithCat({ calorieTarget: 0 })],
        ['a Morning share that is not a whole percent', fileWithCat({ morningShare: 37.5 })],
        ['a Morning share below 0%', fileWithCat({ morningShare: -5 })],
        ['a Morning share over 100%', fileWithCat({ morningShare: 105 })],
        ['daily grams that are not whole', fileWithCat({ pellets: [{ ...RAW_PELLETS, dailyGrams: 30.5 }] })],
        ['daily grams below 0', fileWithCat({ pellets: [{ ...RAW_PELLETS, dailyGrams: -1 }] })],
        [
            'Cans that are not whole quarter-Cans',
            fileWithCat({ wetFoods: [{ ...RAW_WET_FOOD, morningQuarterCans: 1.5 }] }),
        ],
        ['fewer than no morning Cans', fileWithCat({ wetFoods: [{ ...RAW_WET_FOOD, morningQuarterCans: -1 }] })],
        ['fewer than no evening Cans', fileWithCat({ wetFoods: [{ ...RAW_WET_FOOD, eveningQuarterCans: -1 }] })],
    ])('refuses %s as unreadable', (_case, raw) => {
        expectUnreadable(raw);
    });

    it('accepts a Morning share of 0% and of 100%, 0 g of Pellets, no evening Cans, and a Cat with no Pellets', () => {
        const ends = aSettingsFile({
            cats: [
                aCat({ id: 'cat-a', morningShare: 0 }),
                aCat({ id: 'cat-b', morningShare: 100, pellets: [] }),
                aCat({
                    id: 'cat-c',
                    pellets: [
                        { foodId: 'digestive-care', dailyGrams: 30 },
                        { foodId: 'appetite-control-care', dailyGrams: 0 },
                    ],
                    wetFoods: [{ foodId: 'digestive-care-loaf', morningQuarterCans: 2, eveningQuarterCans: 0 }],
                }),
            ],
        });

        expect(parseSettingsFile(ends)).toEqual(ends);
    });
    it('reads a file of the format before daily grams as such, with its Portion sizes and Shares', () => {
        expect(parseSettingsFile({ formatVersion: 2, cats: [{ ...FORMER_CAT_A }] })).toEqual({
            formatVersion: 2,
            cats: [FORMER_CAT_A],
        });
    });

    it('reads a file of the format before Calorie targets as such, with no Calorie target', () => {
        const { calorieTarget, ...untargeted } = FORMER_CAT_A;
        const catB = aFormerCat({ ...CAT_B, pellets: [] });

        expect(parseSettingsFile({ formatVersion: 1, cats: [{ ...untargeted }, { ...catB }] })).toEqual({
            formatVersion: 1,
            cats: [untargeted, catB],
        });
    });

    it('reads a Cat of the format before Calorie targets with no Calorie target, though its fields hold one', () => {
        const { calorieTarget, ...untargeted } = FORMER_CAT_A;

        expect(parseSettingsFile({ formatVersion: 1, cats: [{ ...FORMER_CAT_A }] })).toEqual({
            formatVersion: 1,
            cats: [untargeted],
        });
    });

    it('reads a Cat of the format before Calorie targets with none, though its fields hold an invalid one', () => {
        const { calorieTarget, ...untargeted } = FORMER_CAT_A;

        expect(parseSettingsFile({ formatVersion: 1, cats: [{ ...FORMER_CAT_A, calorieTarget: '205' }] })).toEqual({
            formatVersion: 1,
            cats: [untargeted],
        });
    });

    it.each([
        ['a Portion size that is not a number', fileWithFormerCat({ portionSize: '90' })],
        ['a Portion size that is not a whole percent', fileWithFormerCat({ portionSize: 90.5 })],
        ['a Share that is not a number', fileWithFormerCat({ pellets: [{ ...RAW_SHARE, share: '100' }] })],
        ['a Share that is not a whole percent', fileWithFormerCat({ pellets: [{ ...RAW_SHARE, share: 99.5 }] })],
        [
            'Shares that do not add up to 100%',
            fileWithFormerCat({ pellets: [RAW_SHARE, { foodId: 'appetite-control-care', share: 10 }] }),
        ],
        [
            'a Share below 0%, even when the Shares add up to 100%',
            fileWithFormerCat({
                pellets: [
                    { foodId: 'digestive-care', share: -10 },
                    { foodId: 'dental-care', share: 60 },
                    { foodId: 'appetite-control-care', share: 50 },
                ],
            }),
        ],
        [
            'a Cat of the format before Calorie targets that is',
            { formatVersion: 1, cats: [{ ...FORMER_CAT_A, morningShare: 105 }] },
        ],
    ])('refuses a file of a former format with %s as unreadable', (_case, raw) => {
        expectUnreadable(raw);
    });
});

describe('changeCat', () => {
    it('changes the one Cat named, in its place, and leaves the others as they are', () => {
        const settingsFile = aSettingsFile({
            cats: [aCat({ id: 'first', name: 'First' }), aCat({ id: 'second' }), aCat({ id: 'third', name: 'Third' })],
        });

        const changed = changeCat(settingsFile, 'second', (cat) => ({ ...cat, name: 'Renamed' }));

        expect(changed).toEqual(
            aSettingsFile({
                cats: [
                    aCat({ id: 'first', name: 'First' }),
                    aCat({ id: 'second', name: 'Renamed' }),
                    aCat({ id: 'third', name: 'Third' }),
                ],
            }),
        );
    });
});

describe('addCat', () => {
    it('adds the Cat after the others', () => {
        const settingsFile = aSettingsFile({ cats: [aCat({ id: 'cat-a' })] });

        expect(addCat(settingsFile, aCat({ id: 'cat-b', name: 'Cat B' }))).toEqual(
            aSettingsFile({ cats: [aCat({ id: 'cat-a' }), aCat({ id: 'cat-b', name: 'Cat B' })] }),
        );
    });
});

describe('removeCat', () => {
    it('removes the one Cat named and keeps the others in their order', () => {
        const settingsFile = aSettingsFile({
            cats: [aCat({ id: 'first' }), aCat({ id: 'second' }), aCat({ id: 'third' })],
        });

        expect(removeCat(settingsFile, 'second')).toEqual(
            aSettingsFile({ cats: [aCat({ id: 'first' }), aCat({ id: 'third' })] }),
        );
    });
});

describe('unusedCatId', () => {
    it('gives the first of cat-1, cat-2 and so on that no Cat of the file has', () => {
        expect(unusedCatId(aSettingsFile())).toBe('cat-1');
        expect(unusedCatId(aSettingsFile({ cats: [aCat({ id: 'cat-1' }), aCat({ id: 'cat-3' })] }))).toBe('cat-2');
        expect(unusedCatId(aSettingsFile({ cats: [aCat({ id: 'cat-2' }), aCat({ id: 'cat-1' })] }))).toBe('cat-3');
    });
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

// What the page keeps of a former Cat: everything but its Portion size and Shares.
const inGrams = ({ portionSize, pellets, ...kept }: FormerCat, ...dailyGrams: number[]): Cat => ({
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
            settingsFile: { formatVersion: 3, cats: [] },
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

    it('opens a Cat of the current format with no Calorie target with none, though it is served', () => {
        const settingsFile = aSettingsFile({ cats: [inGrams(WORKED_CAT_B, 52)] });

        expect(savedSettingsOf(found(settingsFile), CATALOG).settingsFile).toEqual(settingsFile);
    });

    it('opens a former Cat whose Ration cannot be worked out with 0 g of Pellets and no Calorie target', () => {
        const noFood = aFormerCat({ id: 'no-food', pellets: [], wetFoods: [] });
        const noProgram = aFormerCat({ id: 'no-program', pellets: [{ foodId: 'gone', share: 100 }] });

        expect(savedSettingsOf(found({ formatVersion: 1, cats: [noFood, noProgram] }), CATALOG).settingsFile).toEqual(
            aSettingsFile({ cats: [inGrams(noFood), inGrams(noProgram, 0)] }),
        );
    });
});
