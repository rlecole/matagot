import { describe, expect, it } from 'vitest';
import { DomainError } from './domainError';
import { aCat } from './mocks/aCat';
import { aCatWithMealCans } from './mocks/aCatWithMealCans';
import { aFormerCat } from './mocks/aFormerCat';
import { aSettingsFile } from './mocks/aSettingsFile';
import { aWetFood } from './mocks/aWetFood';
import {
    CAT_A,
    CAT_A_WITH_ACTIVITY_LEVEL,
    CAT_A_WITH_MEAL_CANS,
    CAT_B,
    FORMATS_WITH_NO_PELLETS_COLUMN,
    FORMER_CAT_A,
    RAW_MEAL_CANS,
    fileWithCat,
    fileWithFormerCat,
    fileWithMealCans,
} from './mocks/catsOfEachFormat';
import { theSettingsFileRead } from './mocks/theSettingsFileRead';
import { parseSettingsFile } from './parseSettingsFile';

const RAW_PELLETS = { foodId: 'digestive-care', dailyGrams: 30, servingTime: 'both' };
const RAW_WET_FOOD = { foodId: 'digestive-care-loaf', dailyQuarterCans: 3, servingTime: 'both' };

const RAW_SHARE = { foodId: 'digestive-care', share: 100 };

// The fields of a Cat in the order they are read, each with a wrong value and what its refusal says.
const FIRST_FAULTS = [
    ['id', 1, 'the identifier of a Cat'],
    ['name', 7, 'the name of cat-a'],
    ['morningShare', 105, 'the Morning share of cat-a'],
    ['measuredWeightLb', 0, 'the Measured weight of cat-a'],
    ['calorieTarget', 0, 'the Calorie target of cat-a'],
] as const;
const ACTIVITY_LEVEL_FAULT = ['activityLevel', 'medium', 'the Activity level of cat-a'] as const;
const FORMER_FAULTS = [
    ['referenceWeightLb', '11', 'the Reference weight of cat-a'],
    ['portionSize', 90.5, 'the Portion size of cat-a'],
] as const;
const FOODS_FAULTS = [
    ['pellets', 'none', "cat-a's Pellets"],
    ['wetFoods', 'none', "cat-a's Wet foods"],
] as const;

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
        ['daily grams that are not a number', fileWithCat({ pellets: [{ ...RAW_PELLETS, dailyGrams: '30' }] })],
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
        [
            'a Share below 0%, even when the Shares add up to 100%',
            fileWithFormerCat({
                pellets: [
                    { foodId: 'digestive-care', share: -10 },
                    { foodId: 'dental-care', share: 60 },
                    { foodId: 'appetite-control-care', share: 50 },
                ],
            }),
            'a Share of cat-a is not a whole number',
        ],
    ])('refuses %s, naming that fault and not one that follows from it', (_case, raw, fault) => {
        expectUnreadable(raw, fault);
    });

    it.each([
        [
            'a Morning share below 0%',
            { morningShare: -5 },
            'Morning share of cat-a is not a whole number in its range.',
        ],
        [
            'a Morning share over 100%',
            { morningShare: 105 },
            'Morning share of cat-a is not a whole number in its range.',
        ],
        [
            'a Morning share that is not a whole percent',
            { morningShare: 37.5 },
            'Morning share of cat-a is not a whole number in its range.',
        ],
        [
            'a Measured weight of 0 lb',
            { measuredWeightLb: 0 },
            'Measured weight of cat-a is not above 0 lb with at most one decimal.',
        ],
        [
            'a Measured weight of 4.55 lb',
            { measuredWeightLb: 4.55 },
            'Measured weight of cat-a is not above 0 lb with at most one decimal.',
        ],
        [
            'a Calorie target of 0 kcal',
            { calorieTarget: 0 },
            'Calorie target of cat-a is not a whole number in its range.',
        ],
        [
            'a Calorie target of 205.5 kcal',
            { calorieTarget: 205.5 },
            'Calorie target of cat-a is not a whole number in its range.',
        ],
    ])('refuses %s, saying what is wrong and for which Cat', (_case, fields, fault) => {
        expectUnreadable(fileWithCat(fields), `Settings file: the ${fault}`);
    });

    it.each([
        ['part of a quarter-Can', { dailyQuarterCans: 1.5 }, 'daily Cans of digestive-care-loaf for cat-a'],
        ['fewer than no Cans', { dailyQuarterCans: -1 }, 'daily Cans of digestive-care-loaf for cat-a'],
        ['an unknown Serving time', { servingTime: 'noon' }, 'Serving time of digestive-care-loaf for cat-a'],
    ])('refuses a Wet food with %s, naming the Cat', (_case, fields, fault) => {
        expectUnreadable(fileWithCat({ wetFoods: [{ ...RAW_WET_FOOD, ...fields }] }), `the ${fault}`);
    });

    it.each([
        [4, CAT_A_WITH_MEAL_CANS],
        [3, CAT_A_WITH_MEAL_CANS],
        [2, FORMER_CAT_A],
        [1, FORMER_CAT_A],
    ])('refuses wrong Cans at either Meal in a file of the format %i, naming the Cat', (format, cat) => {
        for (const quarterCans of [1.5, -1]) {
            for (const [field, meal] of [
                ['morningQuarterCans', 'morning'],
                ['eveningQuarterCans', 'evening'],
            ] as const) {
                const wetFoods = [{ ...RAW_MEAL_CANS, [field]: quarterCans }];

                expectUnreadable(
                    { formatVersion: format, cats: [{ ...cat, wetFoods }] },
                    `the ${meal} Cans of digestive-care-loaf for cat-a`,
                );
            }
        }
    });

    it('refuses a Share over 100%, naming the Cat', () => {
        expectUnreadable(fileWithFormerCat({ pellets: [{ ...RAW_SHARE, share: 101 }] }), 'cat-a');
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
                cats: [CAT_B, { ...CAT_A, pellets: 'none' }, 'Cat C'],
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
            fileWithCat({ pellets: [{ ...RAW_PELLETS, dailyGrams: -1, column: 2, servingTime: 'noon' }] }),
            'the daily grams of a pellet food of cat-a',
        ],
        [
            'the guide column of a pellet food',
            fileWithCat({ pellets: [{ ...RAW_PELLETS, column: 2, servingTime: 'noon' }] }),
            'the guide column of digestive-care for cat-a',
        ],
        [
            'the guide column of a Wet food',
            fileWithCat({ wetFoods: [{ ...RAW_WET_FOOD, column: 2, dailyQuarterCans: -1, servingTime: 'noon' }] }),
            'the guide column of digestive-care-loaf for cat-a',
        ],
        [
            'the daily Cans of a Wet food',
            fileWithCat({ wetFoods: [{ ...RAW_WET_FOOD, dailyQuarterCans: -1, servingTime: 'noon' }] }),
            'the daily Cans of digestive-care-loaf for cat-a',
        ],
        [
            'the guide column of a Wet food with Cans at each Meal',
            fileWithMealCans({ wetFoods: [{ ...RAW_MEAL_CANS, column: 2, morningQuarterCans: -1 }] }),
            'the guide column of digestive-care-loaf for cat-a',
        ],
        [
            'the morning Cans of a Wet food',
            fileWithMealCans({ wetFoods: [{ ...RAW_MEAL_CANS, morningQuarterCans: -1, eveningQuarterCans: -1 }] }),
            'the morning Cans of digestive-care-loaf for cat-a',
        ],
    ])('refuses a file with several faults for the first one: %s', (_case, raw, fault) => {
        expectUnreadable(raw, fault);
    });

    it.each([
        [7, CAT_A, [...FIRST_FAULTS, ...FOODS_FAULTS]],
        [5, CAT_A_WITH_ACTIVITY_LEVEL, [...FIRST_FAULTS, ACTIVITY_LEVEL_FAULT, ...FOODS_FAULTS]],
        [4, CAT_A_WITH_MEAL_CANS, [...FIRST_FAULTS, ACTIVITY_LEVEL_FAULT, ...FOODS_FAULTS]],
        [2, FORMER_CAT_A, [...FIRST_FAULTS, ACTIVITY_LEVEL_FAULT, ...FORMER_FAULTS, ...FOODS_FAULTS]],
    ])('refuses a Cat of the format %i with several wrong fields for the first one', (format, cat, faults) => {
        for (const [index, [, , fault]] of faults.entries()) {
            const wrong = Object.fromEntries(faults.slice(index).map(([field, value]) => [field, value]));

            expectUnreadable({ formatVersion: format, cats: [{ ...cat, ...wrong }] }, fault);
        }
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
        ...FORMATS_WITH_NO_PELLETS_COLUMN,
        [2, FORMER_CAT_A] as const,
        [1, aFormerCat({ pellets: FORMER_CAT_A.pellets })] as const,
    ])('reads no guide column on the Pellets of a file of the format %i, whatever it holds', (format, cat) => {
        for (const column of ['low', 7]) {
            const pellets = cat.pellets.map((food) => ({ ...food, column }));

            expect(parseSettingsFile({ formatVersion: format, cats: [{ ...cat, pellets }] })).toEqual({
                formatVersion: format,
                cats: [cat],
            });
        }
    });

    it.each(FORMATS_WITH_NO_PELLETS_COLUMN)(
        'refuses wrong daily grams in a file of the format %i, naming the Cat',
        (format, cat) => {
            const pellets = [{ foodId: 'digestive-care', dailyGrams: -1 }];

            expectUnreadable(
                { formatVersion: format, cats: [{ ...cat, pellets }] },
                'the daily grams of a pellet food of cat-a',
            );
        },
    );

    it.each([
        [5, CAT_A_WITH_ACTIVITY_LEVEL],
        [4, CAT_A_WITH_MEAL_CANS],
        [3, CAT_A_WITH_MEAL_CANS],
        [2, FORMER_CAT_A],
        [1, aFormerCat()],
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

    it.each([
        ['a valid one', 205],
        ['a wrong one', '205'],
    ])('reads a Cat of the format before Calorie targets with none, though its fields hold %s', (_case, held) => {
        const { calorieTarget, ...untargeted } = FORMER_CAT_A;

        expect(parseSettingsFile({ formatVersion: 1, cats: [{ ...untargeted, calorieTarget: held }] })).toEqual({
            formatVersion: 1,
            cats: [untargeted],
        });
    });

    it.each([
        ['a Reference weight that is not a number', { referenceWeightLb: '11' }, 'the Reference weight of cat-a'],
        ['a Portion size that is not a number', { portionSize: '90' }, 'the Portion size of cat-a'],
        ['a Portion size that is not a whole percent', { portionSize: 90.5 }, 'the Portion size of cat-a'],
    ])('refuses a Former Cat with %s, naming the Cat', (_case, fields, fault) => {
        expectUnreadable(fileWithFormerCat(fields), fault);
    });

    it.each([
        ['a Share that is not a number', fileWithFormerCat({ pellets: [{ ...RAW_SHARE, share: '100' }] })],
        ['a Share that is not a whole percent', fileWithFormerCat({ pellets: [{ ...RAW_SHARE, share: 99.5 }] })],
        [
            'a Cat of the format before Calorie targets that is',
            { formatVersion: 1, cats: [{ ...FORMER_CAT_A, morningShare: 105 }] },
        ],
    ])('refuses a file of a former format with %s as unreadable', (_case, raw) => {
        expectUnreadable(raw);
    });
});
