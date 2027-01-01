import { describe, expect, it } from 'vitest';
import { theShippedCatalog } from '@/domain/mocks/theShippedCatalog';
import { calorieSuggestionsOf } from '@/domain/calories/calorieSuggestions';
import { aCat } from '@/domain/mocks/aCat';
import { aCatBeforePelletsServingTimes } from '@/domain/mocks/aCatBeforePelletsServingTimes';
import { aCatWithActivityLevel } from '@/domain/mocks/aCatWithActivityLevel';
import { aFood } from '@/domain/mocks/aFood';
import { aFormerCat } from '@/domain/mocks/aFormerCat';
import { aFoundSettings } from '@/domain/mocks/aFoundSettings';
import { aSettingsFile } from '@/domain/mocks/aSettingsFile';
import { aWetFood } from '@/domain/mocks/aWetFood';
import { theSavedSettings } from '@/domain/mocks/theSavedSettings';
import {
    workedCatA,
    CAT_A_WET_FOOD,
    workedCatB,
    CAT_B_WET_FOOD,
    workedFormerCatA,
    workedFormerCatB,
    workedMealCansCatA,
    workedMealCansCatB,
} from '@/domain/mocks/workedCats';
import { addOfferedPellets } from '@/domain/cat/pellets';
import { rationOf } from '@/domain/ration/ration';
import { aPellets } from '@/domain/mocks/aPellets';
import { savedSettingsOf } from './savedSettings';
import { UnreadableSettingsFile } from './settingsFile';

const CAT_A = aCat({
    id: 'cat-a',
    measuredWeightLb: 10.4,
    calorieTarget: 205,
    pellets: [{ foodId: 'digestive-care', column: 'low', dailyGrams: 21 }],
});

const CATALOG = theShippedCatalog();

const WITH_NO_GUIDE = [...CATALOG, aFood({ id: 'no-guide', guide: undefined })];

// Cat B as the spec's worked cases weigh it.
const WEIGHED = { measuredWeightLb: 12.8 };

describe('savedSettingsOf', () => {
    it('gives the Settings found with the Revision they were read at', () => {
        const settingsFile = aSettingsFile({ cats: [CAT_A] });

        expect(theSavedSettings(aFoundSettings(settingsFile), CATALOG)).toEqual({
            settingsFile,
            revision: 'revision-1',
        });
    });

    it.each([
        [
            'a column its guide by activity does not give',
            'digestive-care',
            [{ foodId: 'digestive-care', column: 'high', dailyGrams: 30 }],
            [],
        ],
        [
            'a column its guide does not name',
            'satiety-support',
            [{ foodId: 'digestive-care', column: 'low', dailyGrams: 30 }],
            [aWetFood({ foodId: 'satiety-support', column: 'high' })],
        ],
        [
            'a column on a food with no Feeding guide',
            'no-guide',
            [{ foodId: 'no-guide', column: 'low', dailyGrams: 30 }],
            [],
        ],
        [
            'no column on a food with a Feeding guide',
            'digestive-care',
            [{ foodId: 'digestive-care', dailyGrams: 30 }],
            [],
        ],
    ])(
        'refuses a file of the current format with %s as unreadable, naming its revision, the food and the Cat',
        (_case, foodId, pellets, wetFoods) => {
            const stored = aFoundSettings(
                aSettingsFile({ cats: [workedCatA(), aCat({ id: 'cat-b', pellets, wetFoods })] }),
            );

            const refusal = savedSettingsOf(stored, WITH_NO_GUIDE);

            expect(refusal).toBeInstanceOf(UnreadableSettingsFile);
            const reason = `Settings file: the guide column of ${foodId} for cat-b is not one its Feeding guide gives.`;
            expect(refusal).toMatchObject({
                revision: 'revision-1',
                message: reason,
                cause: { kind: 'invalid', message: reason },
            });
        },
    );

    it('names only the first wrong column of a file with several, in one Cat and in the next', () => {
        const wrongTwice = aCat({
            id: 'cat-a',
            pellets: [{ foodId: 'digestive-care', column: 'high', dailyGrams: 30 }],
            wetFoods: [aWetFood({ foodId: 'satiety-support', column: 'high' })],
        });
        const wrongToo = aCat({ id: 'cat-b', pellets: [{ foodId: 'no-guide', column: 'low', dailyGrams: 30 }] });

        expect(
            savedSettingsOf(aFoundSettings(aSettingsFile({ cats: [wrongTwice, wrongToo] })), WITH_NO_GUIDE),
        ).toMatchObject({
            message: 'Settings file: the guide column of digestive-care for cat-a is not one its Feeding guide gives.',
        });
    });

    it('reads any column, or none, on a food gone from the Food catalog, whose card shows the error', () => {
        const settingsFile = aSettingsFile({
            cats: [
                aCat({
                    pellets: [
                        { foodId: 'gone', column: 'high', dailyGrams: 30 },
                        { foodId: 'gone-too', dailyGrams: 30 },
                    ],
                }),
            ],
        });

        expect(theSavedSettings(aFoundSettings(settingsFile), CATALOG).settingsFile).toEqual(settingsFile);
    });

    it('reads a file of the current format with no column on a food with no Feeding guide as it is', () => {
        const settingsFile = aSettingsFile({
            cats: [aCat({ pellets: [{ foodId: 'no-guide', dailyGrams: 30 }], wetFoods: [aWetFood(CAT_A_WET_FOOD)] })],
        });

        expect(theSavedSettings(aFoundSettings(settingsFile), WITH_NO_GUIDE).settingsFile).toEqual(settingsFile);
    });

    it('opens a file of an older format with a food with no Feeding guide, which gets no column', () => {
        const cat = aCatWithActivityLevel({ pellets: [{ foodId: 'no-guide', dailyGrams: 30 }] });

        expect(theSavedSettings(aFoundSettings({ formatVersion: 5, cats: [cat] }), WITH_NO_GUIDE).settingsFile).toEqual(
            aSettingsFile({ cats: [aCat({ pellets: [{ foodId: 'no-guide', dailyGrams: 30 }] })] }),
        );
    });

    it('opens a file of the format 6 in the current one, each pellet food at both Meals, as spec 16 gives', () => {
        const { settingsFile } = theSavedSettings(
            aFoundSettings({ formatVersion: 6, cats: [workedCatA(), workedCatB()].map(aCatBeforePelletsServingTimes) }),
            CATALOG,
        );

        expect(settingsFile).toEqual(aSettingsFile({ cats: [workedCatA(), workedCatB()] }));
        expect(settingsFile.cats.map((cat) => rationOf(cat, CATALOG))).toMatchObject([
            { pellets: [{ morningGrams: 18, eveningGrams: 12 }] },
            { pellets: [{ morningGrams: 30, eveningGrams: 22 }] },
        ]);
    });

    it('starts from a Settings file with no Cat and no Revision when there is no file', () => {
        expect(theSavedSettings({ kind: 'none' }, CATALOG)).toEqual({
            settingsFile: { formatVersion: 7, cats: [] },
            revision: undefined,
        });
    });

    it('opens a file of the format before daily grams with the daily grams its Ration gave, keeping the rest', () => {
        const cats = [workedFormerCatA({ calorieTarget: 150 }), workedFormerCatB({ ...WEIGHED, calorieTarget: 205 })];

        expect(theSavedSettings(aFoundSettings({ formatVersion: 2, cats }), CATALOG)).toEqual({
            settingsFile: aSettingsFile({
                cats: [workedCatA({ calorieTarget: 150 }), workedCatB({ ...WEIGHED, calorieTarget: 205 })],
            }),
            revision: 'revision-1',
        });
    });

    it("opens a file of the format before Calorie targets with each Cat's Calorie target at its Day's calories", () => {
        const cats = [workedFormerCatA(), workedFormerCatB(WEIGHED)];

        expect(theSavedSettings(aFoundSettings({ formatVersion: 1, cats }), CATALOG).settingsFile).toEqual(
            aSettingsFile({
                cats: [workedCatA({ calorieTarget: 144 }), workedCatB({ ...WEIGHED, calorieTarget: 222 })],
            }),
        );
    });

    it("opens a file of the format before each food's guide column with columns from the Cat's Activity level", () => {
        const catB = aCatWithActivityLevel({
            ...workedCatB(),
            activityLevel: 'low',
            pellets: [{ foodId: 'appetite-control-care', dailyGrams: 52 }],
        });

        expect(theSavedSettings(aFoundSettings({ formatVersion: 5, cats: [catB] }), CATALOG).settingsFile).toEqual(
            aSettingsFile({ cats: [workedCatB()] }),
        );
    });

    it('gives Guide calories to both foods of a Cat on Satiety Support at "high" given Appetite Control Care', () => {
        // No shipped guide by activity gives a high column.
        const onSatiety = aCatWithActivityLevel({
            activityLevel: 'high',
            measuredWeightLb: 13,
            wetFoods: [aWetFood(CAT_B_WET_FOOD)],
        });
        const [opened] = theSavedSettings(aFoundSettings({ formatVersion: 5, cats: [onSatiety] }), CATALOG).settingsFile
            .cats;

        const given = opened && addOfferedPellets(opened, CATALOG, 'appetite-control-care');

        // At 13 lb: Guide calories 215 and 177 kcal.
        expect(given && calorieSuggestionsOf(given, CATALOG)).toEqual({
            guideCalories: [
                { foodId: 'appetite-control-care', kcal: 215, isEstimate: false },
                { foodId: 'satiety-support', kcal: 177, isEstimate: false },
            ],
            target: { status: 'suggested', kcal: 177, isEstimate: false },
        });
    });

    it('opens a file of the format before Serving times with Cans by the day and a whole-day share', () => {
        const cats = [workedMealCansCatA({ calorieTarget: 144 }), workedMealCansCatB({ calorieTarget: 222 })];

        expect(theSavedSettings(aFoundSettings({ formatVersion: 4, cats }), CATALOG).settingsFile).toEqual(
            aSettingsFile({ cats: [workedCatA({ calorieTarget: 144 }), workedCatB({ calorieTarget: 222 })] }),
        );
    });

    it("moves Cat B's Meals by one gram, 31 g and 21 g becoming 30 g and 22 g, its daily grams unchanged", () => {
        const [catB] = theSavedSettings(aFoundSettings({ formatVersion: 4, cats: [workedMealCansCatB()] }), CATALOG)
            .settingsFile.cats;

        expect(catB && rationOf(catB, CATALOG)).toMatchObject({
            pellets: [{ dailyGrams: 52, morningGrams: 30, eveningGrams: 22 }],
        });
    });

    it('opens a file of the format before the Reference weight went in the current format, keeping every Cat', () => {
        const cats = [workedMealCansCatA({ calorieTarget: 144 })];

        expect(theSavedSettings(aFoundSettings({ formatVersion: 3, cats }), CATALOG).settingsFile).toEqual(
            aSettingsFile({ cats: [workedCatA({ calorieTarget: 144 })] }),
        );
    });

    it('opens a Cat of the current format with no Calorie target with none, though it is served', () => {
        const settingsFile = aSettingsFile({ cats: [workedCatB(WEIGHED)] });

        expect(theSavedSettings(aFoundSettings(settingsFile), CATALOG).settingsFile).toEqual(settingsFile);
    });

    it('opens a former Cat with no food, or with a food gone from the Food catalog, with no Calorie target', () => {
        const noFood = aFormerCat({ id: 'no-food', pellets: [], wetFoods: [] });
        const unworked = aFormerCat({ id: 'unworked', pellets: [{ foodId: 'gone', share: 100 }] });

        expect(
            theSavedSettings(aFoundSettings({ formatVersion: 1, cats: [noFood, unworked] }), CATALOG).settingsFile,
        ).toEqual(
            aSettingsFile({
                cats: [aCat({ id: 'no-food' }), aCat({ id: 'unworked', pellets: [{ foodId: 'gone', dailyGrams: 0 }] })],
            }),
        );
    });

    it("opens a former Cat off its guides' rows with 0 g of Pellets and no Calorie target, whatever its Cans", () => {
        const offTheRows = workedFormerCatA({ referenceWeightLb: 11.5 });

        const [cat] = theSavedSettings(aFoundSettings({ formatVersion: 1, cats: [offTheRows] }), CATALOG).settingsFile
            .cats;

        expect(cat?.pellets).toEqual([aPellets({ foodId: 'digestive-care', column: 'low', dailyGrams: 0 })]);
        expect(cat).not.toHaveProperty('calorieTarget');
    });

    it('opens a former Cat served no calories with no Calorie target, so its next Save can be read', () => {
        const servedNothing = aFormerCat({ portionSize: 0, pellets: [{ foodId: 'digestive-care', share: 100 }] });

        const [cat] = theSavedSettings(aFoundSettings({ formatVersion: 1, cats: [servedNothing] }), CATALOG)
            .settingsFile.cats;

        expect(cat).toEqual(aCat({ pellets: [{ foodId: 'digestive-care', column: 'low', dailyGrams: 0 }] }));
    });
});
