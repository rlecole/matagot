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
    it('starts with no food, a Morning share of 50%, a Portion size of 100% and a low Activity level', () => {
        expect(newCat({ id: 'cat-c', name: 'Cat C' }, CATALOG)).toMatchObject({
            id: 'cat-c',
            name: 'Cat C',
            pellets: [],
            wetFoods: [],
            morningShare: 50,
            portionSize: 100,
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
            portionSize: 100,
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
        aCat({ id: 'cat-a', referenceWeightLb: 11, pellets: [{ foodId: 'a-food', share: 100 }], ...fields });
    const SAVED_CAT = savedCat();
    const SAVED = aSettingsFile({ cats: [SAVED_CAT] });
    const TRY_OUT = aSettingsFile({ cats: [SAVED_CAT, NEW_CAT] });

    const shownAfter = (change: Cat, tryOut = TRY_OUT): Cat | undefined =>
        changeCatInTryOut(tryOut, SAVED, change, CATALOG).cats.find(({ id }) => id === change.id);
    const fed = (fields: Partial<Cat>): Cat => ({ ...NEW_CAT, pellets: [{ foodId: 'a-food', share: 100 }], ...fields });

    it('moves a new Cat with a Measured weight and a food to the nearest Reference weight and the suggestion', () => {
        // Halfway between 50 g at 11 lb and 60 g at 13 lb, 11.6 lb reads 53 g: 106% of the 50 g Program at 11 lb.
        expect(shownAfter(fed({ measuredWeightLb: 11.6 }))).toMatchObject({ referenceWeightLb: 11, portionSize: 106 });
    });

    it('moves a new Cat to the Reference weight nearest its Measured weight, the heavier one at equal distance', () => {
        const referenceWeightFor = (measuredWeightLb: number) =>
            shownAfter({ ...NEW_CAT, measuredWeightLb })?.referenceWeightLb;
        expect(referenceWeightFor(10.2)).toBe(11);
        expect(referenceWeightFor(8.9)).toBe(7);
        expect(referenceWeightFor(12)).toBe(13);
        expect(referenceWeightFor(25)).toBe(13);
    });

    it('brings a new Cat placed again with no suggestion back to a Portion size of 100%', () => {
        expect(shownAfter(fed({ measuredWeightLb: 25, portionSize: 90 }))).toMatchObject({
            referenceWeightLb: 13,
            portionSize: 100,
        });
        expect(shownAfter({ ...NEW_CAT, measuredWeightLb: 11.6, portionSize: 90 })?.portionSize).toBe(100);
        expect(shownAfter(fed({ portionSize: 90 }))?.portionSize).toBe(100);
    });

    it('moves a new Cat again when its food or Activity level changes', () => {
        const setByHand = { ...NEW_CAT, measuredWeightLb: 11.6, referenceWeightLb: 13 };
        const tryOut = aSettingsFile({ cats: [SAVED_CAT, setByHand] });

        expect(shownAfter(fed({ measuredWeightLb: 11.6, referenceWeightLb: 13 }), tryOut)).toMatchObject({
            referenceWeightLb: 11,
            portionSize: 106,
        });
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
        expect(shownAfter(weighed({ pellets: [{ foodId: 'gone-food', share: 100 }] }))?.referenceWeightLb).toBe(13);
    });

    it("keeps a new Cat's Reference weight and Portion size as set while its weight, activity and foods stay", () => {
        const weighed = aSettingsFile({ cats: [SAVED_CAT, fed({ measuredWeightLb: 11.6, referenceWeightLb: 11 })] });

        expect(
            shownAfter(fed({ measuredWeightLb: 11.6, referenceWeightLb: 13, portionSize: 80 }), weighed),
        ).toMatchObject({ referenceWeightLb: 13, portionSize: 80 });
    });

    it('keeps the Reference weight of a new Cat with no Measured weight placed again', () => {
        expect(shownAfter(fed({ referenceWeightLb: 11 }))?.referenceWeightLb).toBe(11);
    });

    it('keeps a saved Cat as changed: only Use changes its Portion size', () => {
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
            portionSize: 108,
            pellets: [{ foodId: 'appetite-control-care', share: 100 }],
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
        const threeQuarters = catB({
            wetFoods: [
                aWetFood({ foodId: 'satiety-support', column: 'Post Weight-loss Maintenance', morningQuarterCans: 3 }),
            ],
        });
        const step = { foodId: 'satiety-support', meal: 'morning', direction: 'up' } as const;

        expect(
            stepCansInTryOut(aSettingsFile({ cats: [threeQuarters] }), aSettingsFile(), 'cat-b', step, SHIPPED).cats,
        ).toEqual([catB({ calorieTarget: 205 })]);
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
