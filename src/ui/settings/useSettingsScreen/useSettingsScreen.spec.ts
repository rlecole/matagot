import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { CanStep } from '@/domain/cat/cans';
import type { Cat } from '@/domain/cat/cat';
import { aCat } from '@/domain/mocks/aCat';
import { aFood } from '@/domain/mocks/aFood';
import { aWetFood } from '@/domain/mocks/aWetFood';
import { aPellets } from '@/domain/mocks/aPellets';
import type { ServingTime } from '@/domain/ration/servingTime';
import { useSettingsScreen } from './useSettingsScreen';

const CATALOG = [
    aFood({
        id: 'pellets',
        name: 'Some Pellets',
        guide: {
            columns: 'activity',
            rows: [
                { lb: 11, grams: { low: 50, normal: 62 } },
                { lb: 13, grams: { low: 55, normal: 68 } },
            ],
        },
    }),
    aFood({ id: 'other-pellets', name: 'Other Pellets' }),
    aFood({ id: 'unguided-pellets', guide: undefined }),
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
const PELLETS = [aPellets({ foodId: 'pellets', column: 'low', dailyGrams: 50 })];
const TWO_PELLETS = [
    aPellets({ foodId: 'pellets', dailyGrams: 26 }),
    aPellets({ foodId: 'other-pellets', dailyGrams: 24 }),
];

const WET = aWetFood({ foodId: 'wet' });
const NAMED_WET = aWetFood({ foodId: 'named-wet', column: 'Weight Loss' });

const settingsOf = (cat: Cat, onChange: (cat: Cat) => void = vi.fn(), onStepCans: (step: CanStep) => void = vi.fn()) =>
    renderHook(() => useSettingsScreen(cat, CATALOG, onChange, onStepCans)).result.current;

describe('useSettingsScreen', () => {
    it('offers no food to add when one of its foods left the Food catalog', () => {
        const { pelletsToAdd, wetFoodsToAdd } = settingsOf(aCat({ pellets: [{ foodId: 'gone', dailyGrams: 50 }] }));

        expect([...pelletsToAdd, ...wetFoodsToAdd]).toEqual([]);
    });

    it('opens at the top of the page when a Cat opens, not when the open Cat changes', () => {
        const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
        const catA = aCat({ id: 'cat-a', pellets: PELLETS });
        const { rerender } = renderHook(({ cat }) => useSettingsScreen(cat, CATALOG, vi.fn(), vi.fn()), {
            initialProps: { cat: catA },
        });
        expect(scrollTo.mock.calls).toEqual([[0, 0]]);

        rerender({ cat: { ...catA, name: 'Renamed' } });
        expect(scrollTo).toHaveBeenCalledOnce();

        rerender({ cat: aCat({ id: 'cat-b', pellets: PELLETS }) });
        expect(scrollTo.mock.calls).toEqual([
            [0, 0],
            [0, 0],
        ]);
    });

    it("heads the screen with the Cat's name, or Unnamed when the name is empty", () => {
        expect(settingsOf(aCat({ name: 'Cat A' })).heading).toBe('Cat A');
        expect(settingsOf(aCat({ name: '' })).heading).toBe('Unnamed');
        expect(settingsOf(aCat({ name: '  ' })).heading).toBe('Unnamed');
    });

    it('changes the Cat to the name typed', () => {
        const cat = aCat({ name: 'Cat A', pellets: PELLETS });
        const onChange = vi.fn();

        settingsOf(cat, onChange).handleRename('Renamed');

        expect(onChange.mock.calls).toEqual([[{ ...cat, name: 'Renamed' }]]);
    });

    it('records the Measured weight typed or cleared, and leaves the Cat as it is when the weight is refused', () => {
        const cat = aCat({ measuredWeightLb: 12, pellets: PELLETS });
        const onChange = vi.fn();
        const settings = settingsOf(cat, onChange);

        settings.handleSetMeasuredWeight('12.5');
        settings.handleSetMeasuredWeight('');
        settings.handleSetMeasuredWeight('12.55');

        expect(onChange.mock.calls).toStrictEqual([[{ ...cat, measuredWeightLb: 12.5 }], [aCat({ pellets: PELLETS })]]);
    });

    it('records the Calorie target typed or cleared, and leaves the Cat as it is when the target is refused', () => {
        const cat = aCat({ calorieTarget: 222, pellets: PELLETS });
        const onChange = vi.fn();
        const settings = settingsOf(cat, onChange);

        settings.handleSetCalorieTarget('205');
        settings.handleSetCalorieTarget('');
        settings.handleSetCalorieTarget('20.5');

        expect(onChange.mock.calls).toEqual([[{ ...cat, calorieTarget: 205 }], [aCat({ pellets: PELLETS })]]);
    });

    it('copies the Suggested calorie target into the Calorie target on Use', () => {
        const cat = aCat({ measuredWeightLb: 11, pellets: PELLETS, calorieTarget: 60 });
        const onChange = vi.fn();

        settingsOf(cat, onChange).handleUseCalorieSuggestion();

        expect(onChange.mock.calls).toEqual([[{ ...cat, calorieTarget: 50 }]]);
    });

    it('copies an estimated Suggested calorie target into the Calorie target on Use', () => {
        // At 8 lb, beyond the guide's rows at 11 and 13 lb: 42.5 g at 1000 kcal per kg, so 43 kcal.
        const cat = aCat({ measuredWeightLb: 8, pellets: PELLETS, calorieTarget: 60 });
        const onChange = vi.fn();
        const { calorieSuggestions, handleUseCalorieSuggestion } = settingsOf(cat, onChange);

        handleUseCalorieSuggestion();

        expect(calorieSuggestions.target).toEqual({ status: 'suggested', kcal: 43, isEstimate: true });
        expect(onChange.mock.calls).toEqual([[{ ...cat, calorieTarget: 43 }]]);
    });

    it('changes nothing on Use with no Suggested calorie target', () => {
        const onChange = vi.fn();

        settingsOf(aCat({ pellets: PELLETS }), onChange).handleUseCalorieSuggestion();

        expect(onChange).not.toHaveBeenCalled();
    });

    it("lists the Cat's pellet foods, each by name with its daily grams", () => {
        expect(settingsOf(aCat({ pellets: PELLETS })).pellets).toEqual([
            {
                foodId: 'pellets',
                name: 'Some Pellets',
                dailyGrams: 50,
                servingTime: 'both',
                column: 'low',
                columnChoices: [
                    { column: 'low', label: 'low activity' },
                    { column: 'normal', label: 'normal activity' },
                ],
            },
        ]);
    });

    it('offers to add every pellet food the Cat does not eat yet', () => {
        const { pelletsToAdd } = settingsOf(aCat({ pellets: PELLETS }));

        expect(pelletsToAdd.map(({ id }) => id)).toEqual(['other-pellets', 'unguided-pellets']);
    });

    it('adds the pellet food picked, and changes nothing when it is not offered', () => {
        const cat = aCat({ pellets: [] });
        const onChange = vi.fn();
        const settings = settingsOf(cat, onChange);

        settings.handleAddPellets('wet');
        settings.handleAddPellets('other-pellets');

        expect(onChange.mock.calls).toEqual([
            [{ ...cat, pellets: [aPellets({ foodId: 'other-pellets', column: 'low', dailyGrams: 0 })] }],
        ]);
    });

    it('removes the pellet food asked, keeping the Morning share when it was the last', () => {
        const onChange = vi.fn();
        const cat = aCat({ morningShare: 35, pellets: PELLETS });

        settingsOf(cat, onChange).handleRemovePellets('pellets');

        expect(onChange.mock.calls).toEqual([[{ ...cat, pellets: [] }]]);
    });

    it("sets the daily grams typed for the pellet food asked, and leaves the Cat as it is when they're refused", () => {
        const cat = aCat({ pellets: TWO_PELLETS });
        const onChange = vi.fn();
        const settings = settingsOf(cat, onChange);

        settings.handleSetDailyGrams('other-pellets', '30');
        settings.handleSetDailyGrams('other-pellets', '3.5');

        expect(onChange.mock.calls).toEqual([
            [
                {
                    ...cat,
                    pellets: [
                        aPellets({ foodId: 'pellets', dailyGrams: 26 }),
                        aPellets({ foodId: 'other-pellets', dailyGrams: 30 }),
                    ],
                },
            ],
        ]);
    });

    it('sets the daily grams of the percent of target typed, and leaves the Cat as it is when it is refused', () => {
        // Every food is 1000 kcal/kg: 40% of 200 kcal is 80 g.
        const cat = aCat({ calorieTarget: 200, pellets: PELLETS });
        const onChange = vi.fn();
        const settings = settingsOf(cat, onChange);

        settings.handleSetPercentOfTarget('pellets', '40');
        settings.handleSetPercentOfTarget('pellets', '4.5');

        expect(onChange.mock.calls).toEqual([
            [{ ...cat, pellets: [aPellets({ foodId: 'pellets', column: 'low', dailyGrams: 80 })] }],
        ]);
    });

    it("follows the grams typed and a Can step at once with each food's calories for the day", () => {
        const onChange = vi.fn<(cat: Cat) => void>();
        const { result, rerender } = renderHook(
            ({ cat }: { cat: Cat }) => useSettingsScreen(cat, CATALOG, onChange, vi.fn()),
            { initialProps: { cat: aCat({ pellets: PELLETS, wetFoods: [aWetFood({ foodId: 'wet' })] }) } },
        );

        result.current.handleSetDailyGrams('pellets', '30');
        const [[typed]] = onChange.mock.calls;
        rerender({ cat: { ...typed, wetFoods: [aWetFood({ foodId: 'wet', dailyQuarterCans: 2 })] } });

        // 30 g at 1000 kcal/kg; half an 85 g Can at 1000 kcal/kg: 42.5 kcal.
        expect(result.current.foodsCalories).toEqual([
            { foodId: 'pellets', kcal: 30 },
            { foodId: 'wet', kcal: 43 },
        ]);
    });

    it("follows a food added or removed at once with each food's calories for the day", () => {
        const onChange = vi.fn<(cat: Cat) => void>();
        const { result, rerender } = renderHook(
            ({ cat }: { cat: Cat }) => useSettingsScreen(cat, CATALOG, onChange, vi.fn()),
            { initialProps: { cat: aCat({ pellets: PELLETS }) } },
        );

        result.current.handleAddPellets('other-pellets');
        const [[added]] = onChange.mock.calls;
        rerender({ cat: added });
        expect(result.current.foodsCalories.map(({ foodId }) => foodId)).toEqual(['pellets', 'other-pellets']);

        result.current.handleRemovePellets('pellets');
        const [, [removed]] = onChange.mock.calls;
        rerender({ cat: removed });
        expect(result.current.foodsCalories.map(({ foodId }) => foodId)).toEqual(['other-pellets']);
    });

    it('sets the Morning share the slider gives', () => {
        const cat = aCat({ morningShare: 60, pellets: PELLETS });
        const onChange = vi.fn();

        settingsOf(cat, onChange).handleSetMorningShare('25');

        expect(onChange.mock.calls).toEqual([[{ ...cat, morningShare: 25 }]]);
    });

    it("labels the slider's ends from the Cat's Morning share", () => {
        expect(settingsOf(aCat({ morningShare: 0 })).morningShareEnds).toEqual({ morning: 'none', evening: 'all' });
    });

    it('leaves the Morning share to set the split only while a food is served at both Meals', () => {
        const pellets = [aPellets({ foodId: 'pellets', dailyGrams: 30, servingTime: 'evening' })];
        const wetFoodAt = (servingTime: ServingTime) => [aWetFood({ foodId: 'wet', servingTime })];

        expect(settingsOf(aCat({ pellets, wetFoods: wetFoodAt('morning') })).isSplitByMorningShare).toBe(false);
        expect(settingsOf(aCat({ pellets, wetFoods: wetFoodAt('both') })).isSplitByMorningShare).toBe(true);
    });

    it('leaves the Cat as it is when the slider gives a value that is not a Morning share', () => {
        const onChange = vi.fn();

        settingsOf(aCat({ pellets: PELLETS }), onChange).handleSetMorningShare('33');

        expect(onChange).not.toHaveBeenCalled();
    });

    it("lists the Cat's Wet foods by name", () => {
        expect(settingsOf(aCat({ wetFoods: [WET, NAMED_WET] })).wetFoods.map(({ name }) => name)).toEqual([
            'Some Wet Food',
            'Named Wet Food',
        ]);
    });

    it('offers to add every Wet food the Cat does not eat yet', () => {
        const { wetFoodsToAdd } = settingsOf(aCat({ wetFoods: [WET] }));

        expect(wetFoodsToAdd.map(({ id }) => id)).toEqual(['named-wet']);
    });

    it('adds the Wet food picked, and changes nothing when it is not offered', () => {
        const onChange = vi.fn<(cat: Cat) => void>();
        const settings = settingsOf(aCat({ wetFoods: [WET] }), onChange);

        settings.handleAddWetFood('pellets');
        settings.handleAddWetFood('named-wet');

        expect(onChange.mock.calls.map(([cat]) => cat.wetFoods.map(({ foodId }) => foodId))).toEqual([
            ['wet', 'named-wet'],
        ]);
    });

    it('removes the Wet food asked', () => {
        const cat = aCat({ wetFoods: [WET, NAMED_WET] });
        const onChange = vi.fn();

        settingsOf(cat, onChange).handleRemoveWetFood('wet');

        expect(onChange.mock.calls).toEqual([[{ ...cat, wetFoods: [NAMED_WET] }]]);
    });

    it('sets the column picked for a pellet food or a Wet food, and changes nothing for one not offered', () => {
        const cat = aCat({ pellets: PELLETS, wetFoods: [NAMED_WET] });
        const onChange = vi.fn();
        const settings = settingsOf(cat, onChange);

        settings.handleChooseColumn('pellets', 'normal');
        settings.handleChooseColumn('named-wet', 'Post Weight-loss Maintenance');
        settings.handleChooseColumn('pellets', 'high');

        expect(onChange.mock.calls).toEqual([
            [{ ...cat, pellets: [{ ...PELLETS[0], column: 'normal' }] }],
            [{ ...cat, wetFoods: [{ ...NAMED_WET, column: 'Post Weight-loss Maintenance' }] }],
        ]);
    });

    it('moves the Guide calories and the Suggested calorie target when another column is picked', () => {
        const low = aCat({ measuredWeightLb: 11, pellets: PELLETS });
        let picked = low;
        const onChange = (cat: Cat) => {
            picked = cat;
        };
        const { result, rerender } = renderHook(({ cat }) => useSettingsScreen(cat, CATALOG, onChange, vi.fn()), {
            initialProps: { cat: low },
        });
        const { guideCalories, target } = result.current.calorieSuggestions;

        result.current.handleChooseColumn('pellets', 'normal');
        rerender({ cat: picked });

        expect(guideCalories).toEqual([{ foodId: 'pellets', kcal: 50, isEstimate: false }]);
        expect(target).toEqual({ status: 'suggested', kcal: 50, isEstimate: false });
        expect(result.current.calorieSuggestions.guideCalories).toEqual([
            { foodId: 'pellets', kcal: 62, isEstimate: false },
        ]);
        expect(result.current.calorieSuggestions.target).toEqual({ status: 'suggested', kcal: 62, isEstimate: false });
    });

    it('sets the Serving time picked, and leaves the Cat as it is when the value is not one', () => {
        const cat = aCat({ wetFoods: [WET] });
        const onChange = vi.fn();
        const settings = settingsOf(cat, onChange);

        settings.handleChooseServingTime('wet', 'both');
        settings.handleChooseServingTime('wet', 'noon');

        expect(onChange.mock.calls).toEqual([[{ ...cat, wetFoods: [{ ...WET, servingTime: 'both' }] }]]);
    });

    it('passes a Can step on as it is, the way the card steps the Cans, and changes no Cat itself', () => {
        const onChange = vi.fn();
        const onStepCans = vi.fn();

        settingsOf(aCat({ wetFoods: [WET] }), onChange, onStepCans).handleStepCans({ foodId: 'wet', direction: 'up' });

        expect(onStepCans.mock.calls).toEqual([[{ foodId: 'wet', direction: 'up' }]]);
        expect(onChange).not.toHaveBeenCalled();
    });
});
