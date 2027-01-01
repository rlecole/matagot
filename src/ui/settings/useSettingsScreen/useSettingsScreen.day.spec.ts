import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { Cat } from '@/domain/cat/cat';
import { theShippedCatalog } from '@/domain/mocks/theShippedCatalog';
import { aCat } from '@/domain/mocks/aCat';
import { aFood } from '@/domain/mocks/aFood';
import { aPellets } from '@/domain/mocks/aPellets';
import { aSettingsFile } from '@/domain/mocks/aSettingsFile';
import { workedCatA, workedCatB } from '@/domain/mocks/workedCats';
import { changeCatInTryOut, stepCansInTryOut } from '@/domain/cat/newCat';
import { type SettingsScreenValues, useSettingsScreen } from './useSettingsScreen';

const SHIPPED_CATALOG = theShippedCatalog();

// Every food is 1000 kcal/kg.
const CATALOG = [aFood({ id: 'pellets' }), aFood({ id: 'other-pellets' })];
const TWO_PELLETS = [
    aPellets({ foodId: 'pellets', dailyGrams: 26 }),
    aPellets({ foodId: 'other-pellets', dailyGrams: 24 }),
];

// Stands in for the page: the saved Cat sits in a Try-out that the hook's handlers change, as the page's do, and the
// hook is drawn again with the Cat of that Try-out.
const renderTryOut = (saved: Cat) => {
    const savedFile = aSettingsFile({ cats: [saved] });
    let tryOut = savedFile;
    const { result, rerender } = renderHook(() =>
        useSettingsScreen(
            tryOut.cats[0],
            SHIPPED_CATALOG,
            (changed) => {
                tryOut = changeCatInTryOut(tryOut, savedFile, changed, SHIPPED_CATALOG);
            },
            (step) => {
                tryOut = stepCansInTryOut(tryOut, savedFile, saved.id, step, SHIPPED_CATALOG);
            },
        ),
    );
    return (change: (shown: SettingsScreenValues) => void) => {
        change(result.current);
        rerender();
        return result.current;
    };
};

// Cat B's Day: 52 g of Appetite Control Care at 3302 kcal/kg and one 85 g Can of Satiety Support at 590 kcal/kg.
const CAT_B_AT_205 = workedCatB({ calorieTarget: 205 });

describe('useSettingsScreen, the Day’s calories', () => {
    it.each([
        {
            case: 'grams typed',
            saved: CAT_B_AT_205,
            change: (shown: SettingsScreenValues) => shown.pelletsGroup.onSetDailyGrams('appetite-control-care', '40'),
            // 132.1 kcal of Pellets and 50.2 kcal of Wet food.
            day: { kcal: 182, percentOfTarget: 89, calorieTarget: 205 },
        },
        {
            case: 'a Can step',
            saved: CAT_B_AT_205,
            change: (shown: SettingsScreenValues) =>
                shown.wetFoodGroup.onStepCans({ foodId: 'satiety-support', direction: 'up' }),
            // 48 g of Pellets, 158.5 kcal, and one and a quarter Cans, 62.7 kcal.
            day: { kcal: 221, percentOfTarget: 108, calorieTarget: 205 },
        },
        {
            case: 'a food added',
            saved: aCat({ calorieTarget: 205 }),
            change: (shown: SettingsScreenValues) => shown.pelletsGroup.onAddPellets('appetite-control-care'),
            day: { kcal: 0, percentOfTarget: 0, calorieTarget: 205 },
        },
        {
            case: 'a Wet food removed',
            saved: CAT_B_AT_205,
            change: (shown: SettingsScreenValues) => shown.wetFoodGroup.onRemoveWetFood('satiety-support'),
            day: { kcal: 172, percentOfTarget: 84, calorieTarget: 205 },
        },
        {
            case: 'a Calorie target typed',
            saved: workedCatB(),
            change: (shown: SettingsScreenValues) => shown.calorieTargetField.onChange('205'),
            day: { kcal: 222, percentOfTarget: 108, calorieTarget: 205 },
        },
        {
            // Cat A's Day: 30 g of Digestive Care and half a Can of Digestive Care Loaf in Sauce.
            case: 'a Calorie target typed that the Day meets',
            saved: workedCatA(),
            change: (shown: SettingsScreenValues) => shown.calorieTargetField.onChange('144'),
            day: { kcal: 144, percentOfTarget: 100, calorieTarget: 144 },
        },
        {
            case: 'the Calorie target changed',
            saved: CAT_B_AT_205,
            change: (shown: SettingsScreenValues) => shown.calorieTargetField.onChange('225'),
            day: { kcal: 222, percentOfTarget: 99, calorieTarget: 225 },
        },
        {
            case: 'the Calorie target cleared',
            saved: CAT_B_AT_205,
            change: (shown: SettingsScreenValues) => shown.calorieTargetField.onChange(''),
            day: { kcal: 222 },
        },
    ])("follows $case at once with the Day's calories, before Save", ({ saved, change, day }) => {
        const changeTryOut = renderTryOut(saved);

        expect(changeTryOut(change).day).toEqual(day);
    });

    it("follows a food removed at once with the Day's calories, and says nothing once none is left", () => {
        const onChange = vi.fn<(cat: Cat) => void>();
        const { result, rerender } = renderHook(
            ({ cat }: { cat: Cat }) => useSettingsScreen(cat, CATALOG, onChange, vi.fn()),
            { initialProps: { cat: aCat({ pellets: TWO_PELLETS }) } },
        );
        expect(result.current.day).toEqual({ kcal: 50 });

        result.current.pelletsGroup.onRemovePellets('pellets');
        rerender({ cat: onChange.mock.lastCall![0] });
        expect(result.current.day).toEqual({ kcal: 24 });

        result.current.pelletsGroup.onRemovePellets('other-pellets');
        rerender({ cat: onChange.mock.lastCall![0] });
        expect(result.current.day).toBeUndefined();
    });
});

describe('useSettingsScreen, each food’s percent of the Calorie target', () => {
    it.each([
        {
            case: 'grams typed',
            saved: CAT_B_AT_205,
            change: (shown: SettingsScreenValues) => shown.pelletsGroup.onSetDailyGrams('appetite-control-care', '40'),
            // 40 g: 132.08 kcal.
            foods: [
                { foodId: 'appetite-control-care', kcal: 132, percentOfTarget: 64 },
                { foodId: 'satiety-support', kcal: 50, percentOfTarget: 24 },
            ],
        },
        {
            case: 'a Can step',
            saved: CAT_B_AT_205,
            change: (shown: SettingsScreenValues) =>
                shown.wetFoodGroup.onStepCans({ foodId: 'satiety-support', direction: 'up' }),
            // 48 g: 158.5 kcal; one and a quarter Cans: 62.7 kcal.
            foods: [
                { foodId: 'appetite-control-care', kcal: 158, percentOfTarget: 77 },
                { foodId: 'satiety-support', kcal: 63, percentOfTarget: 31 },
            ],
        },
        {
            case: 'a percent typed',
            saved: workedCatB({ calorieTarget: 225 }),
            change: (shown: SettingsScreenValues) =>
                shown.pelletsGroup.onSetPercentOfTarget('appetite-control-care', '30'),
            // 20 g: 66.04 kcal.
            foods: [
                { foodId: 'appetite-control-care', kcal: 66, percentOfTarget: 29 },
                { foodId: 'satiety-support', kcal: 50, percentOfTarget: 22 },
            ],
        },
        {
            case: 'a percent of 40 typed',
            saved: workedCatB({ calorieTarget: 225 }),
            change: (shown: SettingsScreenValues) =>
                shown.pelletsGroup.onSetPercentOfTarget('appetite-control-care', '40'),
            // 27 g: 89.15 kcal.
            foods: [
                { foodId: 'appetite-control-care', kcal: 89, percentOfTarget: 40 },
                { foodId: 'satiety-support', kcal: 50, percentOfTarget: 22 },
            ],
        },
        {
            case: 'a food added',
            saved: aCat({ calorieTarget: 205 }),
            change: (shown: SettingsScreenValues) => shown.pelletsGroup.onAddPellets('appetite-control-care'),
            foods: [{ foodId: 'appetite-control-care', kcal: 0, percentOfTarget: 0 }],
        },
        {
            case: 'a food removed',
            saved: CAT_B_AT_205,
            change: (shown: SettingsScreenValues) => shown.pelletsGroup.onRemovePellets('appetite-control-care'),
            foods: [{ foodId: 'satiety-support', kcal: 50, percentOfTarget: 24 }],
        },
        {
            case: 'a Calorie target typed',
            saved: workedCatB(),
            change: (shown: SettingsScreenValues) => shown.calorieTargetField.onChange('205'),
            foods: [
                { foodId: 'appetite-control-care', kcal: 172, percentOfTarget: 84 },
                { foodId: 'satiety-support', kcal: 50, percentOfTarget: 24 },
            ],
        },
        {
            case: 'the Calorie target changed',
            saved: CAT_B_AT_205,
            change: (shown: SettingsScreenValues) => shown.calorieTargetField.onChange('225'),
            foods: [
                { foodId: 'appetite-control-care', kcal: 172, percentOfTarget: 76 },
                { foodId: 'satiety-support', kcal: 50, percentOfTarget: 22 },
            ],
        },
        {
            case: 'the Calorie target cleared',
            saved: CAT_B_AT_205,
            change: (shown: SettingsScreenValues) => shown.calorieTargetField.onChange(''),
            foods: [
                { foodId: 'appetite-control-care', kcal: 172 },
                { foodId: 'satiety-support', kcal: 50 },
            ],
        },
    ])('follows $case at once with each food’s percent, before Save', ({ saved, change, foods }) => {
        const changeTryOut = renderTryOut(saved);

        expect(changeTryOut(change).pelletsGroup.foodsCalories).toStrictEqual(foods);
    });
});
