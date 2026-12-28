import { describe, expect, it } from 'vitest';
import { aCat } from './mocks/aCat';
import { aFood } from './mocks/aFood';
import { aSettingsFile } from './mocks/aSettingsFile';
import type { Cat } from './cat';
import { parseFoodCatalog } from './foodCatalog';
import shippedCatalog from './foodCatalogFile.json';
import { aWetFood } from './mocks/aWetFood';
import { catToAdd, changeCatInTryOut, newCat, stepCansInTryOut } from './newCat';

const CATALOG = [
    aFood({
        guide: {
            columns: 'activity',
            rows: [
                { lb: 11, grams: { low: 50 } },
                { lb: 7, grams: { low: 35 } },
                { lb: 13, grams: { low: 60 } },
            ],
        },
    }),
    aFood({
        id: 'wet-food',
        kind: 'wet',
        guide: {
            columns: ['Weight Loss', 'Senior Care'],
            rows: [
                { lb: 11, grams: { 'Weight Loss': 200, 'Senior Care': 210 } },
                { lb: 13, grams: { 'Weight Loss': 240, 'Senior Care': 250 } },
            ],
        },
    }),
];

describe('newCat', () => {
    it('starts with no food, a Morning share of 50% and a low Activity level', () => {
        expect(newCat({ id: 'cat-c', name: 'Cat C' }, CATALOG)).toMatchObject({
            id: 'cat-c',
            name: 'Cat C',
            pellets: [],
            wetFoods: [],
            morningShare: 50,
            activityLevel: 'low',
        });
    });

    it('starts with no Calorie target', () => {
        expect(newCat({ id: 'cat-c', name: 'Cat C' }, CATALOG)).not.toHaveProperty('calorieTarget');
    });

    it('starts at the lightest Reference weight offered when no Measured weight is recorded', () => {
        expect(newCat({ id: 'cat-c', name: 'Cat C' }, CATALOG).referenceWeightLb).toBe(7);
    });
});

describe('catToAdd', () => {
    it('is a Cat named New cat, under an identifier no Cat of the file has, with the defaults of newCat', () => {
        const settingsFile = aSettingsFile({ cats: [aCat({ id: 'cat-1' })] });

        expect(catToAdd(settingsFile, settingsFile, CATALOG)).toEqual({
            id: 'cat-2',
            name: 'New cat',
            referenceWeightLb: 7,
            activityLevel: 'low',
            morningShare: 50,
            pellets: [],
            wetFoods: [],
        });
    });

    it('takes no identifier of a saved Cat removed in the Try-out, so the added Cat is new', () => {
        const saved = aSettingsFile({ cats: [aCat({ id: 'cat-1' })] });

        expect(catToAdd(aSettingsFile(), saved, CATALOG).id).toBe('cat-2');
    });
});

describe('changeCatInTryOut', () => {
    const NEW_CAT = newCat({ id: 'cat-c', name: 'Cat C' }, CATALOG);
    const savedCat = (fields: Partial<Cat> = {}): Cat =>
        aCat({ id: 'cat-a', referenceWeightLb: 11, pellets: [{ foodId: 'a-food', dailyGrams: 30 }], ...fields });
    const SAVED_CAT = savedCat();
    const SAVED = aSettingsFile({ cats: [SAVED_CAT] });
    const TRY_OUT = aSettingsFile({ cats: [SAVED_CAT, NEW_CAT] });

    const shownAfter = (change: Cat, tryOut = TRY_OUT): Cat | undefined =>
        changeCatInTryOut(tryOut, SAVED, change, CATALOG).cats.find(({ id }) => id === change.id);
    const fed = (fields: Partial<Cat>): Cat => ({
        ...NEW_CAT,
        pellets: [{ foodId: 'a-food', dailyGrams: 30 }],
        ...fields,
    });

    it('moves a new Cat with a Measured weight and a food to the nearest Reference weight', () => {
        expect(shownAfter(fed({ measuredWeightLb: 11.6, referenceWeightLb: 13 }))?.referenceWeightLb).toBe(11);
    });

    it('moves a new Cat to the Reference weight nearest its Measured weight, the heavier one at equal distance', () => {
        const referenceWeightFor = (measuredWeightLb: number) =>
            shownAfter({ ...NEW_CAT, measuredWeightLb })?.referenceWeightLb;
        expect(referenceWeightFor(10.2)).toBe(11);
        expect(referenceWeightFor(8.9)).toBe(7);
        expect(referenceWeightFor(12)).toBe(13);
        expect(referenceWeightFor(25)).toBe(13);
    });

    it('moves a new Cat again when its food or Activity level changes', () => {
        const setByHand = { ...NEW_CAT, measuredWeightLb: 11.6, referenceWeightLb: 13 };
        const tryOut = aSettingsFile({ cats: [SAVED_CAT, setByHand] });

        expect(shownAfter(fed({ measuredWeightLb: 11.6, referenceWeightLb: 13 }), tryOut)?.referenceWeightLb).toBe(11);
        expect(shownAfter({ ...setByHand, activityLevel: 'normal' }, tryOut)?.referenceWeightLb).toBe(11);
    });

    it('moves a new Cat again when a Wet food or its column changes, not when its Cans do', () => {
        const eating = (column: string, morningQuarterCans = 0): Cat => ({
            ...NEW_CAT,
            measuredWeightLb: 11.6,
            referenceWeightLb: 13,
            wetFoods: [{ foodId: 'wet-food', column, morningQuarterCans, eveningQuarterCans: 0 }],
        });
        const tryOut = aSettingsFile({ cats: [SAVED_CAT, eating('Weight Loss')] });
        const unfed = aSettingsFile({
            cats: [SAVED_CAT, { ...NEW_CAT, measuredWeightLb: 11.6, referenceWeightLb: 13 }],
        });

        expect(shownAfter(eating('Weight Loss'), unfed)?.referenceWeightLb).toBe(11);
        expect(shownAfter(eating('Senior Care'), tryOut)?.referenceWeightLb).toBe(11);
        expect(shownAfter(eating('Weight Loss', 2), tryOut)?.referenceWeightLb).toBe(13);
    });

    it('keeps the Reference weight of a weighed new Cat its foods offer none for', () => {
        const weighed = (fields: Partial<Cat>) => fed({ measuredWeightLb: 11.6, referenceWeightLb: 13, ...fields });

        expect(shownAfter(weighed({ activityLevel: 'normal' }))?.referenceWeightLb).toBe(13);
        expect(shownAfter(weighed({ pellets: [{ foodId: 'gone-food', dailyGrams: 30 }] }))?.referenceWeightLb).toBe(13);
    });

    it("keeps a new Cat's Reference weight as set while its weight, activity and foods stay", () => {
        const weighed = aSettingsFile({ cats: [SAVED_CAT, fed({ measuredWeightLb: 11.6, referenceWeightLb: 11 })] });

        expect(shownAfter(fed({ measuredWeightLb: 11.6, referenceWeightLb: 13 }), weighed)?.referenceWeightLb).toBe(13);
    });

    it('keeps the Reference weight of a new Cat with no Measured weight placed again', () => {
        expect(shownAfter(fed({ referenceWeightLb: 11 }))?.referenceWeightLb).toBe(11);
    });

    it('keeps a saved Cat as changed', () => {
        const weighed = savedCat({ measuredWeightLb: 11.6 });

        expect(shownAfter(weighed)).toEqual(weighed);
    });
});

describe('changeCatInTryOut, for the Calorie target', () => {
    const SHIPPED = parseFoodCatalog(shippedCatalog);
    // 52 g of Appetite Control Care and one Can of Satiety Support, maintenance column, at 13 lb: suggested 205 kcal.
    const catB = (fields: Partial<Cat> = {}): Cat =>
        aCat({
            id: 'cat-b',
            measuredWeightLb: 13,
            referenceWeightLb: 13,
            pellets: [{ foodId: 'appetite-control-care', dailyGrams: 52 }],
            wetFoods: [
                aWetFood({ foodId: 'satiety-support', column: 'Post Weight-loss Maintenance', morningQuarterCans: 4 }),
            ],
            ...fields,
        });
    // With no Can, the day is Appetite Control Care alone: its Guide calories at 13 lb, 214.6 kcal.
    const unserved = catB({
        wetFoods: [aWetFood({ foodId: 'satiety-support', column: 'Post Weight-loss Maintenance' })],
    });

    const shownAfter = (shown: Cat, change: Cat, saved = aSettingsFile()): Cat | undefined =>
        changeCatInTryOut(aSettingsFile({ cats: [shown] }), saved, change, SHIPPED).cats[0];

    it('moves the Calorie target of a new Cat to the Suggested calorie target when a change moves it', () => {
        expect(shownAfter(unserved, catB())?.calorieTarget).toBe(205);
        expect(shownAfter(catB({ calorieTarget: 205 }), unserved)?.calorieTarget).toBe(215);
    });

    it('keeps a Calorie target typed by hand while the suggestion stays, and moves it when the suggestion does', () => {
        expect(shownAfter(catB({ calorieTarget: 205 }), catB({ calorieTarget: 230 }))?.calorieTarget).toBe(230);
        expect(shownAfter(unserved, catB({ calorieTarget: 230 }))?.calorieTarget).toBe(205);
    });

    it("moves a new Cat's Calorie target with the suggestion when its Cans are stepped", () => {
        // With no Pellets served, one quarter-Can makes the day Satiety Support alone: its Guide calories, 177 kcal.
        const nothingServed = { ...unserved, pellets: [{ foodId: 'appetite-control-care', dailyGrams: 0 }] };
        const step = { foodId: 'satiety-support', meal: 'morning', direction: 'up' } as const;

        expect(
            stepCansInTryOut(aSettingsFile({ cats: [nothingServed] }), aSettingsFile(), 'cat-b', step, SHIPPED).cats,
        ).toMatchObject([{ calorieTarget: 177, wetFoods: [{ morningQuarterCans: 1 }] }]);
    });

    it('steps the Cans of a saved Cat, its Pellets keeping the day: Cat B goes from 52 g to 48 g', () => {
        const saved = aSettingsFile({ cats: [catB({ calorieTarget: 222 })] });
        const step = { foodId: 'satiety-support', meal: 'evening', direction: 'up' } as const;

        expect(stepCansInTryOut(saved, saved, 'cat-b', step, SHIPPED).cats).toMatchObject([
            { calorieTarget: 222, pellets: [{ dailyGrams: 48 }], wetFoods: [{ eveningQuarterCans: 1 }] },
        ]);
    });

    it('takes the Calorie target off a new Cat when the suggestion goes', () => {
        const unweighed = catB({ measuredWeightLb: undefined, calorieTarget: 205 });

        expect(shownAfter(catB({ calorieTarget: 205 }), unweighed)).not.toHaveProperty('calorieTarget');
    });

    it('keeps the Calorie target of a saved Cat when the suggestion moves', () => {
        const saved = aSettingsFile({ cats: [catB({ calorieTarget: 222 })] });

        expect(shownAfter(unserved, catB({ calorieTarget: 222 }), saved)?.calorieTarget).toBe(222);
    });
});
