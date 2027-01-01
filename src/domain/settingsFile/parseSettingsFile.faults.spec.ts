import { describe, it } from 'vitest';
import {
    CAT_A,
    CAT_A_WITH_ACTIVITY_LEVEL,
    CAT_A_WITH_MEAL_CANS,
    CAT_B,
    FORMER_CAT_A,
    RAW_MEAL_CANS,
    RAW_PELLETS,
    RAW_SHARE,
    RAW_WET_FOOD,
    fileWithCat,
    fileWithFormerCat,
    fileWithMealCans,
} from '@/domain/mocks/catsOfEachFormat';
import { expectUnreadable } from '@/domain/mocks/expectUnreadable';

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

describe('the fault parseSettingsFile refuses a file for', () => {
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
});
