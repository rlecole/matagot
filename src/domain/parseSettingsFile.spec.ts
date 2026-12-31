import { describe, expect, it } from 'vitest';
import { DomainError } from './domainError';
import { aCat } from './mocks/aCat';
import { aCatWithActivityLevel } from './mocks/aCatWithActivityLevel';
import { aCatWithMealCans } from './mocks/aCatWithMealCans';
import { aFormerCat } from './mocks/aFormerCat';
import { aSettingsFile } from './mocks/aSettingsFile';
import { aWetFood } from './mocks/aWetFood';
import { theSettingsFileRead } from './mocks/theSettingsFileRead';
import { parseSettingsFile } from './parseSettingsFile';

const CAT_A = aCat({
    id: 'cat-a',
    name: 'Cat A',
    measuredWeightLb: 10.4,
    morningShare: 40,
    calorieTarget: 205,
    pellets: [
        { foodId: 'digestive-care', column: 'normal', dailyGrams: 21, servingTime: 'morning' },
        { foodId: 'appetite-control-care', column: 'low', dailyGrams: 9, servingTime: 'evening' },
    ],
    wetFoods: [aWetFood({ foodId: 'digestive-care-loaf', column: 'low', dailyQuarterCans: 3, servingTime: 'both' })],
});
const CAT_B = aCat({
    id: 'cat-b',
    name: 'Cat B',
    wetFoods: [aWetFood({ foodId: 'weight-loss-loaf', column: 'loss', dailyQuarterCans: 4, servingTime: 'evening' })],
});

const RAW_PELLETS = { foodId: 'digestive-care', dailyGrams: 30, servingTime: 'both' };
const RAW_WET_FOOD = { foodId: 'digestive-care-loaf', dailyQuarterCans: 3, servingTime: 'both' };
const RAW_MEAL_CANS = { foodId: 'digestive-care-loaf', morningQuarterCans: 2, eveningQuarterCans: 1 };

const fileWithCat = (fields: Record<string, unknown>): unknown => ({
    formatVersion: 7,
    cats: [{ ...CAT_A, ...fields }],
});

// Cat A as the format before guide columns for each food holds it: one Activity level, and no column on its Pellets.
const CAT_A_WITH_ACTIVITY_LEVEL = aCatWithActivityLevel({
    ...CAT_A,
    activityLevel: 'normal',
    pellets: [{ foodId: 'digestive-care', dailyGrams: 21 }],
});

// Cat A as the formats before Serving times hold it, its Cans given at each Meal.
const CAT_A_WITH_MEAL_CANS = aCatWithMealCans({ ...CAT_A_WITH_ACTIVITY_LEVEL, wetFoods: [RAW_MEAL_CANS] });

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

const expectUnreadable = (raw: unknown, message = ''): void => {
    const refusal = parseSettingsFile(raw);
    expect(refusal).toBeInstanceOf(DomainError);
    expect(refusal).toHaveProperty('kind', 'invalid');
    expect(refusal).toHaveProperty('message', expect.stringContaining(message));
};

describe('parseSettingsFile', () => {
    it('reads every Cat in their order, each pellet food at its Serving time, from the parsed JSON of the file', () => {
        const settingsFile = aSettingsFile({ cats: [CAT_A, CAT_B] });

        expect(parseSettingsFile(JSON.parse(JSON.stringify(settingsFile)))).toEqual(settingsFile);
    });

    it.each([
        ['another format version', { formatVersion: 8, cats: [] }],
        ['Cats that are not a list', { formatVersion: 7, cats: {} }],
        ["a list holding a Cat's fields as a Cat", { formatVersion: 7, cats: [Object.assign([], CAT_A)] }],
        [
            'two Cats with the same identifier',
            { formatVersion: 7, cats: [CAT_A, aCat({ id: CAT_A.id, name: 'Cat B' })] },
        ],
        ['a Calorie target that is not a number', fileWithCat({ calorieTarget: '205' })],
        ['a name that is not text', fileWithCat({ name: 7 })],
        ['a Measured weight that is not a number', fileWithCat({ measuredWeightLb: '10.4' })],
        ['no Morning share', fileWithCat({ morningShare: undefined })],
        ['Pellets that are not a list', fileWithCat({ pellets: 'digestive-care' })],
        ['daily grams that are not a number', fileWithCat({ pellets: [{ ...RAW_PELLETS, dailyGrams: '30' }] })],
        ['a guide column of Pellets that is not text', fileWithCat({ pellets: [{ ...RAW_PELLETS, column: 2 }] })],
        ['Pellets with no daily grams, as a Share', fileWithCat({ pellets: [RAW_SHARE] })],
        ['Pellets with no Serving time', fileWithCat({ pellets: [{ ...RAW_PELLETS, servingTime: undefined }] })],
        ['no Wet foods', fileWithCat({ wetFoods: undefined })],
        ['a Wet food that is not an object', fileWithCat({ wetFoods: [3] })],
        ['a Wet food with no food identifier', fileWithCat({ wetFoods: [{ ...RAW_WET_FOOD, foodId: 4 }] })],
        ['a guide column that is not text', fileWithCat({ wetFoods: [{ ...RAW_WET_FOOD, column: 2 }] })],
        ['daily Cans that are not a number', fileWithCat({ wetFoods: [{ ...RAW_WET_FOOD, dailyQuarterCans: '3' }] })],
        ['no Serving time', fileWithCat({ wetFoods: [{ ...RAW_WET_FOOD, servingTime: undefined }] })],
        ['Cans at each Meal in the current format', fileWithCat({ wetFoods: [RAW_MEAL_CANS] })],
        ['a Measured weight below 0', fileWithCat({ measuredWeightLb: -10.4 })],
        ['a Morning share that is not a whole percent', fileWithCat({ morningShare: 37.5 })],
        ['a Morning share below 0%', fileWithCat({ morningShare: -5 })],
        ['a Morning share over 100%', fileWithCat({ morningShare: 105 })],
        [
            'Cans that are not whole quarter-Cans',
            fileWithCat({ wetFoods: [{ ...RAW_WET_FOOD, dailyQuarterCans: 1.5 }] }),
        ],
        ['fewer than no Cans a day', fileWithCat({ wetFoods: [{ ...RAW_WET_FOOD, dailyQuarterCans: -1 }] })],
    ])('refuses %s as unreadable', (_case, raw) => {
        expectUnreadable(raw);
    });

    it.each([
        ['a file that is not an object', ['not', 'an', 'object'], 'the file is not an object'],
        ['a Cat that is not an object', { formatVersion: 7, cats: ['Cat A'] }, 'a Cat is not an object'],
        ['a Cat with no identifier', fileWithCat({ id: undefined }), 'the identifier of a Cat is not text'],
        [
            'Pellets that are not an object',
            fileWithCat({ pellets: ['digestive-care'] }),
            "one of cat-a's Pellets is not an object",
        ],
    ])('refuses %s, naming that fault and not one that follows from it', (_case, raw, fault) => {
        expectUnreadable(raw, fault);
    });

    it.each([
        ['that is not whole kcal', 205.5],
        ['of 0 kcal', 0],
    ])('refuses a Calorie target %s, saying it is not a whole number in its range', (_case, calorieTarget) => {
        expectUnreadable(
            fileWithCat({ calorieTarget }),
            'Settings file: the Calorie target of cat-a is not a whole number in its range.',
        );
    });

    it.each([
        ['a Measured weight of 0 lb', fileWithCat({ measuredWeightLb: 0 })],
        ['a Measured weight with more than one decimal', fileWithCat({ measuredWeightLb: 4.55 })],
        [
            'a Wet food with an unknown Serving time',
            fileWithCat({ wetFoods: [{ ...RAW_WET_FOOD, servingTime: 'noon' }] }),
        ],
        ['fewer than no morning Cans', fileWithFormerCat({ wetFoods: [{ ...RAW_MEAL_CANS, morningQuarterCans: -1 }] })],
        ['fewer than no evening Cans', fileWithFormerCat({ wetFoods: [{ ...RAW_MEAL_CANS, eveningQuarterCans: -1 }] })],
        ['a Share over 100%', fileWithFormerCat({ pellets: [{ ...RAW_SHARE, share: 101 }] })],
    ])('refuses %s, naming the Cat', (_case, raw) => {
        expectUnreadable(raw, 'cat-a');
    });

    it.each([
        ['daily grams below 0', { dailyGrams: -1 }, 'the daily grams of a pellet food of cat-a is not a whole number'],
        [
            'daily grams not whole',
            { dailyGrams: 30.5 },
            'the daily grams of a pellet food of cat-a is not a whole number',
        ],
        [
            'an unknown Serving time',
            { servingTime: 'noon' },
            'the Serving time of digestive-care for cat-a is not both, morning, evening.',
        ],
        ['a food identifier that is not text', { foodId: 4 }, 'a food identifier of cat-a is not text.'],
    ])('refuses a pellet food with %s, saying what is wrong and for which Cat', (_case, fields, fault) => {
        expectUnreadable(fileWithCat({ pellets: [{ ...RAW_PELLETS, ...fields }] }), `Settings file: ${fault}`);
    });

    it('refuses Shares that do not add up to 100%, naming the Cat and the total', () => {
        const pellets = [
            { foodId: 'digestive-care', share: 60 },
            { foodId: 'appetite-control-care', share: 30 },
        ];

        expectUnreadable(fileWithFormerCat({ pellets }), 'Settings file: the Shares of cat-a add up to 90%, not 100%.');
    });

    it.each([
        [
            'the first Cat',
            {
                formatVersion: 7,
                cats: [CAT_B, { ...CAT_A, pellets: 'none' }, { ...CAT_A, id: 'cat-c', pellets: 'none' }],
            },
            "cat-a's Pellets is not a list",
        ],
        [
            'the first pellet food',
            fileWithCat({
                pellets: [
                    RAW_PELLETS,
                    { ...RAW_PELLETS, foodId: 'dental-care', servingTime: 'noon' },
                    { ...RAW_PELLETS, foodId: 4 },
                ],
                wetFoods: 'none',
            }),
            'the Serving time of dental-care for cat-a',
        ],
        [
            'the daily grams of a pellet food',
            fileWithCat({ pellets: [{ ...RAW_PELLETS, dailyGrams: -1, servingTime: 'noon' }] }),
            'the daily grams of a pellet food of cat-a',
        ],
        [
            'the guide column of a pellet food',
            fileWithCat({ pellets: [{ ...RAW_PELLETS, column: 2, servingTime: 'noon' }] }),
            'the guide column of digestive-care for cat-a',
        ],
    ])('refuses a file with several faults for the first one: %s', (_case, raw, fault) => {
        expectUnreadable(raw, fault);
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

    it.each([
        [6, CAT_A],
        [5, CAT_A_WITH_ACTIVITY_LEVEL],
        [4, CAT_A_WITH_MEAL_CANS],
    ])(
        'opens each pellet food of a file of the format %i at both Meals, whatever Serving time it holds',
        (format, cat) => {
            const raw = {
                formatVersion: format,
                cats: [{ ...cat, pellets: [{ ...RAW_PELLETS, servingTime: 'morning' }] }],
            };

            expect(theSettingsFileRead(raw).cats[0]?.pellets).toEqual([
                { foodId: 'digestive-care', dailyGrams: 30, servingTime: 'both' },
            ]);
        },
    );

    it('reads the guide column of each pellet food of a file of the format 6, opening it at both Meals', () => {
        const raw = {
            formatVersion: 6,
            cats: [{ ...CAT_A, pellets: [{ ...RAW_PELLETS, column: 'low', servingTime: 'morning' }] }],
        };

        expect(theSettingsFileRead(raw).cats[0]?.pellets).toEqual([
            { foodId: 'digestive-care', column: 'low', dailyGrams: 30, servingTime: 'both' },
        ]);
    });

    it.each([
        [5, 'low', CAT_A_WITH_ACTIVITY_LEVEL],
        [4, 'low', CAT_A_WITH_MEAL_CANS],
        [3, 'low', CAT_A_WITH_MEAL_CANS],
        [5, 7, CAT_A_WITH_ACTIVITY_LEVEL],
        [4, 7, CAT_A_WITH_MEAL_CANS],
        [3, 7, CAT_A_WITH_MEAL_CANS],
    ])(
        'reads no guide column on the Pellets of a file of the format %i, whatever it holds: %s',
        (format, column, cat) => {
            const pellets = [{ foodId: 'digestive-care', column, dailyGrams: 21 }];
            const raw = { formatVersion: format, cats: [{ ...cat, pellets }] };

            expect(parseSettingsFile(raw)).toEqual({ formatVersion: format, cats: [cat] });
        },
    );

    it.each([
        [5, CAT_A_WITH_ACTIVITY_LEVEL],
        [4, CAT_A_WITH_MEAL_CANS],
        [2, FORMER_CAT_A],
    ])('reads each Activity level in a file of the format %i, and refuses any other, naming the Cat', (format, cat) => {
        const fileAt = (activityLevel: string) => ({ formatVersion: format, cats: [{ ...cat, activityLevel }] });

        for (const level of ['low', 'normal', 'high']) {
            expect(parseSettingsFile(fileAt(level))).toEqual(fileAt(level));
        }
        expectUnreadable(fileAt('medium'), 'the Activity level of cat-a');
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
