import { describe, expect, it } from 'vitest';
import { DomainError } from './domainError';
import { aCat } from './mocks/aCat';
import { aSettingsFile } from './mocks/aSettingsFile';
import { addCat, changeCat, parseSettingsFile, removeCat, savedSettingsOf, unusedCatId } from './settingsFile';

const CAT_A = aCat({
    id: 'cat-a',
    name: 'Cat A',
    referenceWeightLb: 11,
    measuredWeightLb: 10.4,
    activityLevel: 'normal',
    portionSize: 90,
    morningShare: 40,
    pellets: [
        { foodId: 'digestive-care', share: 70 },
        { foodId: 'satiety-support', share: 30 },
    ],
    wetFoods: [{ foodId: 'digestive-care-loaf', morningQuarterCans: 2, eveningQuarterCans: 1 }],
});
const CAT_B = aCat({
    id: 'cat-b',
    name: 'Cat B',
    wetFoods: [{ foodId: 'weight-loss-loaf', column: 'loss', morningQuarterCans: 0, eveningQuarterCans: 4 }],
});

const RAW_PELLETS = { foodId: 'digestive-care', share: 100 };
const RAW_WET_FOOD = { foodId: 'digestive-care-loaf', morningQuarterCans: 2, eveningQuarterCans: 1 };

const fileWithCat = (fields: Record<string, unknown>): unknown => ({
    formatVersion: 1,
    cats: [{ ...CAT_A, ...fields }],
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
        ['another format version', { formatVersion: 2, cats: [] }],
        ['Cats that are not a list', { formatVersion: 1, cats: {} }],
        ['a Cat that is not an object', { formatVersion: 1, cats: ['Cat A'] }],
        ["a list holding a Cat's fields as a Cat", { formatVersion: 1, cats: [Object.assign([], CAT_A)] }],
        [
            'two Cats with the same identifier',
            { formatVersion: 1, cats: [CAT_A, aCat({ id: CAT_A.id, name: 'Cat B' })] },
        ],
        ['a Cat with no identifier', fileWithCat({ id: undefined })],
        ['a name that is not text', fileWithCat({ name: 7 })],
        ['a Reference weight that is not a number', fileWithCat({ referenceWeightLb: '11' })],
        ['a Measured weight that is not a number', fileWithCat({ measuredWeightLb: '10.4' })],
        ['an unknown Activity level', fileWithCat({ activityLevel: 'medium' })],
        ['a Portion size that is not a number', fileWithCat({ portionSize: '90' })],
        ['no Morning share', fileWithCat({ morningShare: undefined })],
        ['Pellets that are not a list', fileWithCat({ pellets: 'digestive-care' })],
        ['Pellets that are not an object', fileWithCat({ pellets: ['digestive-care'] })],
        ['Pellets with no food identifier', fileWithCat({ pellets: [{ ...RAW_PELLETS, foodId: undefined }] })],
        ['a Share that is not a number', fileWithCat({ pellets: [{ ...RAW_PELLETS, share: '100' }] })],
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
        ['a Portion size that is not a whole percent', fileWithCat({ portionSize: 90.5 })],
        ['a Morning share that is not a whole percent', fileWithCat({ morningShare: 37.5 })],
        ['a Morning share below 0%', fileWithCat({ morningShare: -5 })],
        ['a Morning share over 100%', fileWithCat({ morningShare: 105 })],
        ['a Share that is not a whole percent', fileWithCat({ pellets: [{ ...RAW_PELLETS, share: 99.5 }] })],
        [
            'Shares that do not add up to 100%',
            fileWithCat({ pellets: [RAW_PELLETS, { foodId: 'satiety-support', share: 10 }] }),
        ],
        [
            'Cans that are not whole quarter-Cans',
            fileWithCat({ wetFoods: [{ ...RAW_WET_FOOD, morningQuarterCans: 1.5 }] }),
        ],
        [
            'a Share below 0%, even when the Shares add up to 100%',
            fileWithCat({
                pellets: [
                    { foodId: 'digestive-care', share: -10 },
                    { foodId: 'satiety-support', share: 60 },
                    { foodId: 'appetite-control-care', share: 50 },
                ],
            }),
        ],
        ['fewer than no morning Cans', fileWithCat({ wetFoods: [{ ...RAW_WET_FOOD, morningQuarterCans: -1 }] })],
        ['fewer than no evening Cans', fileWithCat({ wetFoods: [{ ...RAW_WET_FOOD, eveningQuarterCans: -1 }] })],
    ])('refuses %s as unreadable', (_case, raw) => {
        expectUnreadable(raw);
    });

    it('accepts a Morning share and a Share of 0% and of 100%, no evening Cans, and a Cat with no Pellets', () => {
        const ends = aSettingsFile({
            cats: [
                aCat({ id: 'cat-a', morningShare: 0 }),
                aCat({ id: 'cat-b', morningShare: 100, pellets: [] }),
                aCat({
                    id: 'cat-c',
                    pellets: [
                        { foodId: 'digestive-care', share: 100 },
                        { foodId: 'satiety-support', share: 0 },
                    ],
                    wetFoods: [{ foodId: 'digestive-care-loaf', morningQuarterCans: 2, eveningQuarterCans: 0 }],
                }),
            ],
        });

        expect(parseSettingsFile(ends)).toEqual(ends);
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

describe('savedSettingsOf', () => {
    it('gives the Settings found with the Revision they were read at', () => {
        const settingsFile = aSettingsFile({ cats: [CAT_A] });

        expect(
            savedSettingsOf({
                kind: 'found',
                settingsFile,
                revision: 'revision-1',
                isOneOfSeveral: true,
                modifiedAt: new Date('2026-12-01'),
            }),
        ).toEqual({ settingsFile, revision: 'revision-1' });
    });

    it('starts from a Settings file with no Cat and no Revision when there is no file', () => {
        expect(savedSettingsOf({ kind: 'none' })).toEqual({
            settingsFile: { formatVersion: 1, cats: [] },
            revision: undefined,
        });
    });
});
