import { describe, expect, it } from 'vitest';
import { DomainError } from './domainError';
import { aCat } from './mocks/aCat';
import { aCatWithMealCans } from './mocks/aCatWithMealCans';
import { aFormerCat } from './mocks/aFormerCat';
import { aSettingsFile } from './mocks/aSettingsFile';
import { aWetFood } from './mocks/aWetFood';
import { addCat, changeCat, parseSettingsFile, removeCat, unusedCatId } from './settingsFile';

const CAT_A = aCat({
    id: 'cat-a',
    name: 'Cat A',
    measuredWeightLb: 10.4,
    activityLevel: 'normal',
    morningShare: 40,
    calorieTarget: 205,
    pellets: [
        { foodId: 'digestive-care', dailyGrams: 21 },
        { foodId: 'appetite-control-care', dailyGrams: 9 },
    ],
    wetFoods: [aWetFood({ foodId: 'digestive-care-loaf', dailyQuarterCans: 3, servingTime: 'both' })],
});
const CAT_B = aCat({
    id: 'cat-b',
    name: 'Cat B',
    wetFoods: [aWetFood({ foodId: 'weight-loss-loaf', column: 'loss', dailyQuarterCans: 4, servingTime: 'evening' })],
});

const RAW_PELLETS = { foodId: 'digestive-care', dailyGrams: 30 };
const RAW_WET_FOOD = { foodId: 'digestive-care-loaf', dailyQuarterCans: 3, servingTime: 'both' };
const RAW_MEAL_CANS = { foodId: 'digestive-care-loaf', morningQuarterCans: 2, eveningQuarterCans: 1 };

const fileWithCat = (fields: Record<string, unknown>): unknown => ({
    formatVersion: 5,
    cats: [{ ...CAT_A, ...fields }],
});

// Cat A as the formats before Serving times hold it, its Cans given at each Meal.
const CAT_A_WITH_MEAL_CANS = aCatWithMealCans({ ...CAT_A, wetFoods: [RAW_MEAL_CANS] });

const fileWithMealCans = (fields: Record<string, unknown>): unknown => ({
    formatVersion: 4,
    cats: [{ ...CAT_A_WITH_MEAL_CANS, ...fields }],
});

// A Cat of the format before daily grams, its Pellets set by a Portion size and Shares.
const FORMER_CAT_A = aFormerCat({
    ...CAT_A_WITH_MEAL_CANS,
    referenceWeightLb: 11,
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
        ['another format version', { formatVersion: 6, cats: [] }],
        ['Cats that are not a list', { formatVersion: 5, cats: {} }],
        ['a Cat that is not an object', { formatVersion: 5, cats: ['Cat A'] }],
        ["a list holding a Cat's fields as a Cat", { formatVersion: 5, cats: [Object.assign([], CAT_A)] }],
        [
            'two Cats with the same identifier',
            { formatVersion: 5, cats: [CAT_A, aCat({ id: CAT_A.id, name: 'Cat B' })] },
        ],
        ['a Calorie target that is not a number', fileWithCat({ calorieTarget: '205' })],
        ['a Cat with no identifier', fileWithCat({ id: undefined })],
        ['a name that is not text', fileWithCat({ name: 7 })],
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
        ['daily Cans that are not a number', fileWithCat({ wetFoods: [{ ...RAW_WET_FOOD, dailyQuarterCans: '3' }] })],
        ['no Serving time', fileWithCat({ wetFoods: [{ ...RAW_WET_FOOD, servingTime: undefined }] })],
        ['an unknown Serving time', fileWithCat({ wetFoods: [{ ...RAW_WET_FOOD, servingTime: 'noon' }] })],
        ['Cans at each Meal in the current format', fileWithCat({ wetFoods: [RAW_MEAL_CANS] })],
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
            fileWithCat({ wetFoods: [{ ...RAW_WET_FOOD, dailyQuarterCans: 1.5 }] }),
        ],
        ['fewer than no Cans a day', fileWithCat({ wetFoods: [{ ...RAW_WET_FOOD, dailyQuarterCans: -1 }] })],
    ])('refuses %s as unreadable', (_case, raw) => {
        expectUnreadable(raw);
    });

    it.each([
        ['that is not whole kcal', 205.5],
        ['of 0 kcal', 0],
    ])('refuses a Calorie target %s, saying it is not a whole number in its range', (_case, calorieTarget) => {
        expect(() => parseSettingsFile(fileWithCat({ calorieTarget }))).toThrow(
            'Settings file: the Calorie target of cat-a is not a whole number in its range.',
        );
    });

    it('accepts a Morning share of 0% and of 100%, 0 g of Pellets, no Can, and a Cat with no Pellets', () => {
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
                    wetFoods: [
                        aWetFood({ foodId: 'digestive-care-loaf', dailyQuarterCans: 0, servingTime: 'morning' }),
                    ],
                }),
            ],
        });

        expect(parseSettingsFile(ends)).toEqual(ends);
    });

    it('reads a file of the format before Serving times as such, with the Cans of each Meal', () => {
        const catB = aCatWithMealCans({ id: 'cat-b', wetFoods: [{ ...RAW_MEAL_CANS, column: 'loss' }] });

        expect(parseSettingsFile({ formatVersion: 4, cats: [{ ...CAT_A_WITH_MEAL_CANS }, { ...catB }] })).toEqual({
            formatVersion: 4,
            cats: [CAT_A_WITH_MEAL_CANS, catB],
        });
    });

    it("reads a file of the format before the Reference weight went with each Cat's Reference weight dropped", () => {
        const raw = { formatVersion: 3, cats: [{ ...CAT_A_WITH_MEAL_CANS, referenceWeightLb: 11 }] };

        expect(parseSettingsFile(raw)).toEqual({ formatVersion: 3, cats: [CAT_A_WITH_MEAL_CANS] });
    });

    it.each([
        [
            'morning Cans that are not a number',
            fileWithMealCans({ wetFoods: [{ ...RAW_MEAL_CANS, morningQuarterCans: '2' }] }),
        ],
        ['no evening Cans', fileWithMealCans({ wetFoods: [{ ...RAW_MEAL_CANS, eveningQuarterCans: undefined }] })],
        ['fewer than no morning Cans', fileWithMealCans({ wetFoods: [{ ...RAW_MEAL_CANS, morningQuarterCans: -1 }] })],
        ['fewer than no evening Cans', fileWithMealCans({ wetFoods: [{ ...RAW_MEAL_CANS, eveningQuarterCans: -1 }] })],
        [
            'Cans that are not whole quarter-Cans',
            fileWithMealCans({ wetFoods: [{ ...RAW_MEAL_CANS, morningQuarterCans: 1.5 }] }),
        ],
        ['a daily count of Cans', fileWithMealCans({ wetFoods: [RAW_WET_FOOD] })],
    ])('refuses a file of the format before Serving times with %s as unreadable', (_case, raw) => {
        expectUnreadable(raw);
    });

    it('reads a file of the format before daily grams as such, with its Portion sizes and Shares', () => {
        expect(parseSettingsFile({ formatVersion: 2, cats: [{ ...FORMER_CAT_A }] })).toEqual({
            formatVersion: 2,
            cats: [FORMER_CAT_A],
        });
    });

    it('reads a file of the format before Calorie targets as such, with no Calorie target', () => {
        const { calorieTarget, ...untargeted } = FORMER_CAT_A;
        const catB = aFormerCat({ id: 'cat-b', name: 'Cat B', pellets: [] });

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
        ['a Reference weight that is not a number', fileWithFormerCat({ referenceWeightLb: '11' })],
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
