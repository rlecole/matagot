import { describe, expect, it } from 'vitest';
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
    RAW_PELLETS,
    RAW_SHARE,
    RAW_WET_FOOD,
    fileWithCat,
    fileWithFormerCat,
    fileWithMealCans,
} from './mocks/catsOfEachFormat';
import { expectUnreadable } from './mocks/expectUnreadable';
import { theSettingsFileRead } from './mocks/theSettingsFileRead';
import { parseSettingsFile } from './parseSettingsFile';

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
