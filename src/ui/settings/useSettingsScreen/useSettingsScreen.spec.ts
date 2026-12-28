import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { Cat } from '@/domain/cat';
import { aCat } from '@/domain/mocks/aCat';
import { aFood } from '@/domain/mocks/aFood';
import { aWetFood } from '@/domain/mocks/aWetFood';
import { useSettingsScreen } from './useSettingsScreen';

const CATALOG = [
    aFood({
        id: 'pellets',
        name: 'Some Pellets',
        guide: {
            columns: 'activity',
            rows: [
                { lb: 11, grams: { low: 50, normal: 62 } },
                { lb: 13, grams: { low: 55 } },
            ],
        },
    }),
    aFood({ id: 'other-pellets', name: 'Other Pellets' }),
    aFood({ id: 'heavy-pellets', guide: { columns: 'activity', rows: [{ lb: 13, grams: { low: 60 } }] } }),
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
    aFood({ id: 'heavy-wet', kind: 'wet', guide: { columns: 'activity', rows: [{ lb: 13, grams: { low: 200 } }] } }),
];
const PELLETS = [{ foodId: 'pellets', share: 100 }];
const TWO_PELLETS = [
    { foodId: 'pellets', share: 70 },
    { foodId: 'other-pellets', share: 30 },
];

const WET = aWetFood({ foodId: 'wet' });
const NAMED_WET = aWetFood({ foodId: 'named-wet', column: 'Weight Loss' });

const settingsOf = (cat: Cat, onChange: (cat: Cat) => void = vi.fn()) =>
    renderHook(() => useSettingsScreen(cat, CATALOG, onChange)).result.current;

describe('useSettingsScreen', () => {
    it("offers only the Reference weights and Activity levels every one of the Cat's foods publishes", () => {
        const { referenceWeights, activityLevels } = settingsOf(aCat({ referenceWeightLb: 11, pellets: PELLETS }));

        expect(referenceWeights).toEqual([11, 13]);
        expect(activityLevels).toEqual(['low', 'normal']);
    });

    it('also offers the values the Cat has when they no longer fit, so the screen shows them', () => {
        const { referenceWeights, activityLevels } = settingsOf(
            aCat({ referenceWeightLb: 9, activityLevel: 'normal', pellets: PELLETS }),
        );

        expect(referenceWeights).toEqual([9, 11]);
        expect(activityLevels).toEqual(['normal']);
    });

    it('offers only the values the Cat has, and no food to add, when one of its foods left the Food catalog', () => {
        const { referenceWeights, activityLevels, pelletsToAdd, wetFoodsToAdd } = settingsOf(
            aCat({ referenceWeightLb: 11, activityLevel: 'low', pellets: [{ foodId: 'gone', share: 100 }] }),
        );

        expect(referenceWeights).toEqual([11]);
        expect(activityLevels).toEqual(['low']);
        expect([...pelletsToAdd, ...wetFoodsToAdd]).toEqual([]);
    });

    it('opens at the top of the page when a Cat opens, not when the open Cat changes', () => {
        const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
        const catA = aCat({ id: 'cat-a', portionSize: 80, pellets: PELLETS });
        const { rerender } = renderHook(({ cat }) => useSettingsScreen(cat, CATALOG, vi.fn()), {
            initialProps: { cat: catA },
        });
        expect(scrollTo.mock.calls).toEqual([[0, 0]]);

        rerender({ cat: { ...catA, portionSize: 81 } });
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

    it('steps the Portion size in the direction given', () => {
        const cat = aCat({ portionSize: 80, pellets: PELLETS });
        const onChange = vi.fn();
        const settings = settingsOf(cat, onChange);

        settings.handleStepPortionSize('down');
        settings.handleStepPortionSize('up');

        expect(onChange.mock.calls).toEqual([[{ ...cat, portionSize: 79 }], [{ ...cat, portionSize: 81 }]]);
    });

    it('changes the Cat to the name, Reference weight or Activity level picked', () => {
        const cat = aCat({ name: 'Cat A', referenceWeightLb: 11, activityLevel: 'low', pellets: PELLETS });
        const onChange = vi.fn();
        const settings = settingsOf(cat, onChange);

        settings.handleRename('Renamed');
        settings.handleChooseReferenceWeight('13');
        settings.handleChooseActivityLevel('normal');

        expect(onChange.mock.calls).toEqual([
            [{ ...cat, name: 'Renamed' }],
            [{ ...cat, referenceWeightLb: 13 }],
            [{ ...cat, activityLevel: 'normal' }],
        ]);
    });

    it('leaves the Cat as it is when the Activity level picked is not one', () => {
        const onChange = vi.fn();

        settingsOf(aCat({ pellets: PELLETS }), onChange).handleChooseActivityLevel('medium');

        expect(onChange).not.toHaveBeenCalled();
    });

    it('records the Measured weight typed, and leaves the Cat as it is when the weight is refused', () => {
        const cat = aCat({ measuredWeightLb: 12, pellets: PELLETS });
        const onChange = vi.fn();
        const settings = settingsOf(cat, onChange);

        settings.handleSetMeasuredWeight('12.5');
        settings.handleSetMeasuredWeight('12.55');

        expect(onChange.mock.calls).toEqual([[{ ...cat, measuredWeightLb: 12.5 }]]);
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

    it('suggests a Portion size from the Measured weight, and Use copies it into the Portion size', () => {
        // Halfway between the 11 lb and 13 lb rows: 52.5 g of a 50 g Program.
        const cat = aCat({ referenceWeightLb: 11, measuredWeightLb: 12, portionSize: 80, pellets: PELLETS });
        const onChange = vi.fn();
        const settings = settingsOf(cat, onChange);

        settings.handleUseSuggestion();

        expect(onChange.mock.calls).toEqual([[{ ...cat, portionSize: 105 }]]);
    });

    it('changes nothing on Use when the Measured weight is beyond the guide', () => {
        const onChange = vi.fn();
        const settings = settingsOf(aCat({ referenceWeightLb: 11, measuredWeightLb: 14, pellets: PELLETS }), onChange);

        settings.handleUseSuggestion();

        expect(settings.suggestion).toEqual({ status: 'beyond-guide' });
        expect(onChange).not.toHaveBeenCalled();
    });

    it('gives the Suggested calorie target', () => {
        // 50 g a day at 11 lb, at 1000 kcal per kg.
        const cat = aCat({ measuredWeightLb: 11, pellets: PELLETS });

        expect(settingsOf(cat).calorieSuggestions.target).toEqual({ status: 'suggested', kcal: 50 });
    });

    it('gives the Guide calories', () => {
        // 50 g a day at 11 lb, at 1000 kcal per kg.
        const cat = aCat({ measuredWeightLb: 11, pellets: PELLETS });

        expect(settingsOf(cat).calorieSuggestions.guideCalories).toEqual([
            { foodId: 'pellets', kcal: 50, isEstimate: false },
        ]);
    });

    it('copies the Suggested calorie target into the Calorie target on Use', () => {
        const cat = aCat({ measuredWeightLb: 11, pellets: PELLETS, calorieTarget: 60 });
        const onChange = vi.fn();

        settingsOf(cat, onChange).handleUseCalorieSuggestion();

        expect(onChange.mock.calls).toEqual([[{ ...cat, calorieTarget: 50 }]]);
    });

    it('changes nothing on Use with no Suggested calorie target', () => {
        const onChange = vi.fn();

        settingsOf(aCat({ pellets: PELLETS }), onChange).handleUseCalorieSuggestion();

        expect(onChange).not.toHaveBeenCalled();
    });

    it("lists the Cat's pellet foods, each by name with what its Share shows", () => {
        expect(settingsOf(aCat({ pellets: PELLETS })).pellets).toEqual([
            { foodId: 'pellets', name: 'Some Pellets', share: 100, shown: 'none' },
        ]);
    });

    it('offers to add only the pellet foods with a Program for this Cat that it does not eat yet', () => {
        const { pelletsToAdd } = settingsOf(aCat({ referenceWeightLb: 11, pellets: PELLETS }));

        expect(pelletsToAdd.map(({ id }) => id)).toEqual(['other-pellets']);
    });

    it('adds the pellet food picked, and changes nothing when it is not offered', () => {
        const cat = aCat({ pellets: [] });
        const onChange = vi.fn();
        const settings = settingsOf(cat, onChange);

        settings.handleAddPellets('heavy-pellets');
        settings.handleAddPellets('other-pellets');

        expect(onChange.mock.calls).toEqual([[{ ...cat, pellets: [{ foodId: 'other-pellets', share: 100 }] }]]);
    });

    it('removes the pellet food asked, keeping the Morning share when it was the last', () => {
        const onChange = vi.fn();
        const cat = aCat({ morningShare: 35, pellets: PELLETS });

        settingsOf(cat, onChange).handleRemovePellets('pellets');

        expect(onChange.mock.calls).toEqual([[{ ...cat, pellets: [] }]]);
    });

    it('steps the Share of the pellet food asked by 5%, the last one taking the rest', () => {
        const cat = aCat({ pellets: TWO_PELLETS });
        const onChange = vi.fn();

        settingsOf(cat, onChange).handleStepShare('pellets', 'down');

        expect(onChange.mock.calls).toEqual([
            [
                {
                    ...cat,
                    pellets: [
                        { foodId: 'pellets', share: 65 },
                        { foodId: 'other-pellets', share: 35 },
                    ],
                },
            ],
        ]);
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

    it('offers to add only the Wet foods with a Program for this Cat that it does not eat yet', () => {
        const { wetFoodsToAdd } = settingsOf(aCat({ referenceWeightLb: 11, wetFoods: [WET] }));

        expect(wetFoodsToAdd.map(({ id }) => id)).toEqual(['named-wet']);
    });

    it('adds the Wet food picked, and changes nothing when it is not offered', () => {
        const onChange = vi.fn<(cat: Cat) => void>();
        const settings = settingsOf(aCat({ referenceWeightLb: 11, wetFoods: [WET] }), onChange);

        settings.handleAddWetFood('heavy-wet');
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

    it('sets the column picked', () => {
        const cat = aCat({ wetFoods: [NAMED_WET] });
        const onChange = vi.fn();

        settingsOf(cat, onChange).handleChooseColumn('named-wet', 'Post Weight-loss Maintenance');

        expect(onChange.mock.calls).toEqual([
            [{ ...cat, wetFoods: [{ ...NAMED_WET, column: 'Post Weight-loss Maintenance' }] }],
        ]);
    });

    it('steps the Cans of the Wet food asked at the Meal asked', () => {
        const cat = aCat({ wetFoods: [WET, NAMED_WET] });
        const onChange = vi.fn();

        settingsOf(cat, onChange).handleStepCans({ foodId: 'named-wet', meal: 'morning', direction: 'up' });

        expect(onChange.mock.calls).toEqual([[{ ...cat, wetFoods: [WET, { ...NAMED_WET, morningQuarterCans: 1 }] }]]);
    });
});
