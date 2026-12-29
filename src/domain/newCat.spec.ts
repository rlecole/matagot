import { describe, expect, it } from 'vitest';
import { aCat } from './mocks/aCat';
import { aSettingsFile } from './mocks/aSettingsFile';
import type { Cat } from './cat';
import { parseFoodCatalog } from './foodCatalog';
import shippedCatalog from './foodCatalogFile.json';
import { aWetFood } from './mocks/aWetFood';
import { MAINTENANCE, workedCatB } from './mocks/workedCats';
import { catToAdd, changeCatInTryOut, newCat, stepCansInTryOut } from './newCat';

describe('newCat', () => {
    it('starts with no food and a Morning share of 50%', () => {
        expect(newCat({ id: 'cat-c', name: 'Cat C' })).toMatchObject({
            id: 'cat-c',
            name: 'Cat C',
            pellets: [],
            wetFoods: [],
            morningShare: 50,
        });
    });

    it('starts with no Calorie target', () => {
        expect(newCat({ id: 'cat-c', name: 'Cat C' })).not.toHaveProperty('calorieTarget');
    });
});

describe('catToAdd', () => {
    it('is a Cat named New cat, under an identifier no Cat of the file has, with the defaults of newCat', () => {
        const settingsFile = aSettingsFile({ cats: [aCat({ id: 'cat-1' })] });

        expect(catToAdd(settingsFile, settingsFile)).toEqual({
            id: 'cat-2',
            name: 'New cat',
            morningShare: 50,
            pellets: [],
            wetFoods: [],
        });
    });

    it('takes no identifier of a saved Cat removed in the Try-out, so the added Cat is new', () => {
        const saved = aSettingsFile({ cats: [aCat({ id: 'cat-1' })] });

        expect(catToAdd(aSettingsFile(), saved).id).toBe('cat-2');
    });
});

describe('changeCatInTryOut, for the Calorie target', () => {
    const SHIPPED = parseFoodCatalog(shippedCatalog);
    const NO_CAN = [aWetFood({ foodId: 'satiety-support', column: MAINTENANCE })];
    // Cat B at 13 lb: suggested 205 kcal. With no Can, the day is Appetite Control Care alone:
    // its Guide calories at 13 lb, 214.6 kcal.
    const unserved = workedCatB({ measuredWeightLb: 13, wetFoods: NO_CAN });

    const shownAfter = (shown: Cat, change: Cat, saved = aSettingsFile()): Cat | undefined =>
        changeCatInTryOut(aSettingsFile({ cats: [shown] }), saved, change, SHIPPED).cats[0];

    it('moves the Calorie target of a new Cat to the Suggested calorie target when a change moves it', () => {
        expect(shownAfter(unserved, workedCatB({ measuredWeightLb: 13 }))?.calorieTarget).toBe(205);
        expect(shownAfter(workedCatB({ measuredWeightLb: 13, calorieTarget: 205 }), unserved)?.calorieTarget).toBe(215);
    });

    it('keeps a Calorie target typed by hand while the suggestion stays, and moves it when the suggestion does', () => {
        expect(
            shownAfter(
                workedCatB({ measuredWeightLb: 13, calorieTarget: 205 }),
                workedCatB({ measuredWeightLb: 13, calorieTarget: 230 }),
            )?.calorieTarget,
        ).toBe(230);
        expect(shownAfter(unserved, workedCatB({ measuredWeightLb: 13, calorieTarget: 230 }))?.calorieTarget).toBe(205);
    });

    it("moves a new Cat's Calorie target with the suggestion when its Cans are stepped", () => {
        // With no Pellets served, one quarter-Can makes the day Satiety Support alone: its Guide calories, 177 kcal.
        const nothingServed = workedCatB({
            measuredWeightLb: 13,
            pellets: [{ foodId: 'appetite-control-care', column: 'low', dailyGrams: 0 }],
            wetFoods: NO_CAN,
        });
        const step = { foodId: 'satiety-support', direction: 'up' } as const;

        expect(
            stepCansInTryOut(aSettingsFile({ cats: [nothingServed] }), aSettingsFile(), 'cat-b', step, SHIPPED).cats,
        ).toMatchObject([{ calorieTarget: 177, wetFoods: [{ dailyQuarterCans: 1 }] }]);
    });

    it('steps the Cans of a saved Cat, its Pellets keeping the day: Cat B goes from 52 g to 48 g', () => {
        const saved = aSettingsFile({ cats: [workedCatB({ measuredWeightLb: 13, calorieTarget: 222 })] });
        const step = { foodId: 'satiety-support', direction: 'up' } as const;

        expect(stepCansInTryOut(saved, saved, 'cat-b', step, SHIPPED).cats).toMatchObject([
            { calorieTarget: 222, pellets: [{ dailyGrams: 48 }], wetFoods: [{ dailyQuarterCans: 5 }] },
        ]);
    });

    it('takes the Calorie target off a new Cat when the suggestion goes', () => {
        const unweighed = workedCatB({ measuredWeightLb: undefined, calorieTarget: 205 });

        expect(shownAfter(workedCatB({ measuredWeightLb: 13, calorieTarget: 205 }), unweighed)).not.toHaveProperty(
            'calorieTarget',
        );
    });

    it('still suggests no Calorie target for a new Cat with no food, with or without a Measured weight', () => {
        const weighed = aCat({ measuredWeightLb: 13 });

        expect(shownAfter(aCat(), weighed)).not.toHaveProperty('calorieTarget');
        expect(shownAfter(weighed, aCat())).not.toHaveProperty('calorieTarget');
    });

    it('keeps the Calorie target of a saved Cat when the suggestion moves', () => {
        const saved = aSettingsFile({ cats: [workedCatB({ measuredWeightLb: 13, calorieTarget: 222 })] });

        expect(
            shownAfter(unserved, workedCatB({ measuredWeightLb: 13, calorieTarget: 222 }), saved)?.calorieTarget,
        ).toBe(222);
    });

    it('gives a saved Cat with no Calorie target none when the suggestion moves', () => {
        const saved = aSettingsFile({ cats: [unserved] });

        expect(shownAfter(unserved, workedCatB({ measuredWeightLb: 13 }), saved)).not.toHaveProperty('calorieTarget');
    });
});
