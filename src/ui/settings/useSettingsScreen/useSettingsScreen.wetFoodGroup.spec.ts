import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { CanStep } from '@/domain/cat/cans';
import type { Cat } from '@/domain/cat/cat';
import { aCat } from '@/domain/mocks/aCat';
import { aFood } from '@/domain/mocks/aFood';
import { aWetFood } from '@/domain/mocks/aWetFood';
import { useSettingsScreen } from './useSettingsScreen';

const CATALOG = [
    aFood({ id: 'pellets' }),
    aFood({ id: 'wet', name: 'Some Wet Food', kind: 'wet' }),
    aFood({
        id: 'named-wet',
        name: 'Named Wet Food',
        kind: 'wet',
        guide: {
            columns: ['Weight Loss', 'Post Weight-loss Maintenance'],
            rows: [{ lb: 11, grams: { 'Weight Loss': 215, 'Post Weight-loss Maintenance': 225 } }],
        },
    }),
];
const WET = aWetFood({ foodId: 'wet' });
const NAMED_WET = aWetFood({
    foodId: 'named-wet',
    column: 'Weight Loss',
    dailyQuarterCans: 2,
    servingTime: 'morning',
});

const wetFoodGroupOf = (
    cat: Cat,
    onChange: (cat: Cat) => void = vi.fn(),
    onStepCans: (step: CanStep) => void = vi.fn(),
) => renderHook(() => useSettingsScreen(cat, CATALOG, onChange, onStepCans)).result.current.wetFoodGroup;

describe('useSettingsScreen, the Wet food group', () => {
    it("lists the Cat's Wet foods, each by name with its daily Cans, Serving time and columns", () => {
        expect(wetFoodGroupOf(aCat({ wetFoods: [WET, NAMED_WET] })).wetFoods).toEqual([
            {
                foodId: 'wet',
                name: 'Some Wet Food',
                dailyQuarterCans: 0,
                servingTime: 'evening',
                columnChoices: [
                    { column: 'low', label: 'low activity' },
                    { column: 'normal', label: 'normal activity' },
                ],
            },
            {
                foodId: 'named-wet',
                name: 'Named Wet Food',
                dailyQuarterCans: 2,
                servingTime: 'morning',
                column: 'Weight Loss',
                columnChoices: [
                    { column: 'Weight Loss', label: 'Weight Loss' },
                    { column: 'Post Weight-loss Maintenance', label: 'Post Weight-loss Maintenance' },
                ],
            },
        ]);
    });

    it('gives the Wet food group the calories for the day and the Guide calories of each food', () => {
        // Half an 85 g Can at 1000 kcal per kg: 42.5 kcal; the guide gives 215 g at 11 lb for Weight Loss.
        const { foodsCalories, guideCalories } = wetFoodGroupOf(aCat({ measuredWeightLb: 11, wetFoods: [NAMED_WET] }));

        expect(foodsCalories).toEqual([{ foodId: 'named-wet', kcal: 43 }]);
        expect(guideCalories).toEqual([{ foodId: 'named-wet', kcal: 215, isEstimate: false }]);
    });

    it('offers to add every Wet food the Cat does not eat yet', () => {
        const { wetFoodsToAdd } = wetFoodGroupOf(aCat({ wetFoods: [WET] }));

        expect(wetFoodsToAdd.map(({ id }) => id)).toEqual(['named-wet']);
    });

    it('offers no Wet food to add when one of its foods left the Food catalog', () => {
        const { wetFoodsToAdd } = wetFoodGroupOf(aCat({ pellets: [{ foodId: 'gone', dailyGrams: 50 }] }));

        expect(wetFoodsToAdd).toEqual([]);
    });

    it('adds the Wet food picked after the others, and changes nothing when it is not offered', () => {
        const onChange = vi.fn<(cat: Cat) => void>();
        const wetFoodGroup = wetFoodGroupOf(aCat({ wetFoods: [WET] }), onChange);

        wetFoodGroup.onAddWetFood('pellets');
        wetFoodGroup.onAddWetFood('named-wet');

        expect(onChange.mock.calls.map(([cat]) => cat.wetFoods.map(({ foodId }) => foodId))).toEqual([
            ['wet', 'named-wet'],
        ]);
    });

    it('removes the Wet food asked, and leaves the others as they are', () => {
        const cat = aCat({ wetFoods: [WET, NAMED_WET] });
        const onChange = vi.fn();

        wetFoodGroupOf(cat, onChange).onRemoveWetFood('wet');

        expect(onChange.mock.calls).toEqual([[{ ...cat, wetFoods: [NAMED_WET] }]]);
    });

    it('sets the column picked for a Wet food', () => {
        const cat = aCat({ wetFoods: [WET, NAMED_WET] });
        const onChange = vi.fn();

        wetFoodGroupOf(cat, onChange).onChooseColumn('named-wet', 'Post Weight-loss Maintenance');

        expect(onChange.mock.calls).toEqual([
            [{ ...cat, wetFoods: [WET, { ...NAMED_WET, column: 'Post Weight-loss Maintenance' }] }],
        ]);
    });

    it('sets the Serving time picked for a Wet food, and changes nothing when the value is not one', () => {
        const cat = aCat({ wetFoods: [WET, NAMED_WET] });
        const onChange = vi.fn();
        const wetFoodGroup = wetFoodGroupOf(cat, onChange);

        wetFoodGroup.onChooseServingTime('named-wet', 'both');
        wetFoodGroup.onChooseServingTime('named-wet', 'noon');

        expect(onChange.mock.calls).toEqual([[{ ...cat, wetFoods: [WET, { ...NAMED_WET, servingTime: 'both' }] }]]);
    });

    it('passes a Can step on as it is, the way the card steps the Cans, and changes no Cat itself', () => {
        const onChange = vi.fn();
        const onStepCans = vi.fn();
        const wetFoodGroup = wetFoodGroupOf(aCat({ wetFoods: [WET] }), onChange, onStepCans);

        wetFoodGroup.onStepCans({ foodId: 'wet', direction: 'up' });
        wetFoodGroup.onStepCans({ foodId: 'wet', direction: 'down' });

        expect(onStepCans.mock.calls).toEqual([
            [{ foodId: 'wet', direction: 'up' }],
            [{ foodId: 'wet', direction: 'down' }],
        ]);
        expect(onChange).not.toHaveBeenCalled();
    });
});
