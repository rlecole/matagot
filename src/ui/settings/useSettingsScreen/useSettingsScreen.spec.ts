import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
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
];
const PELLETS = [aPellets({ foodId: 'pellets', column: 'low', dailyGrams: 50 })];

const settingsOf = (cat: Cat, onChange: (cat: Cat) => void = vi.fn()) =>
    renderHook(() => useSettingsScreen(cat, CATALOG, onChange, vi.fn())).result.current;

describe('useSettingsScreen', () => {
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

        settingsOf(cat, onChange).onRename('Renamed');

        expect(onChange.mock.calls).toEqual([[{ ...cat, name: 'Renamed' }]]);
    });

    it('records the Measured weight typed or cleared, and leaves the Cat as it is when the weight is refused', () => {
        const cat = aCat({ measuredWeightLb: 12, pellets: PELLETS });
        const onChange = vi.fn();
        const settings = settingsOf(cat, onChange);

        settings.onSetMeasuredWeight('12.5');
        settings.onSetMeasuredWeight('');
        settings.onSetMeasuredWeight('12.55');

        expect(onChange.mock.calls).toStrictEqual([[{ ...cat, measuredWeightLb: 12.5 }], [aCat({ pellets: PELLETS })]]);
    });

    it('records the Calorie target typed or cleared, and leaves the Cat as it is when the target is refused', () => {
        const cat = aCat({ calorieTarget: 222, pellets: PELLETS });
        const onChange = vi.fn();
        const settings = settingsOf(cat, onChange);

        expect(settings.calorieTargetField.calorieTarget).toBe(222);

        settings.calorieTargetField.onChange('205');
        settings.calorieTargetField.onChange('');
        settings.calorieTargetField.onChange('20.5');

        expect(onChange.mock.calls).toEqual([[{ ...cat, calorieTarget: 205 }], [aCat({ pellets: PELLETS })]]);
    });

    it('copies the Suggested calorie target into the Calorie target on Use', () => {
        const cat = aCat({ measuredWeightLb: 11, pellets: PELLETS, calorieTarget: 60 });
        const onChange = vi.fn();

        settingsOf(cat, onChange).calorieTargetField.onUseSuggestion();

        expect(onChange.mock.calls).toEqual([[{ ...cat, calorieTarget: 50 }]]);
    });

    it('copies an estimated Suggested calorie target into the Calorie target on Use', () => {
        // At 8 lb, beyond the guide's rows at 11 and 13 lb: 42.5 g at 1000 kcal per kg, so 43 kcal.
        const cat = aCat({ measuredWeightLb: 8, pellets: PELLETS, calorieTarget: 60 });
        const onChange = vi.fn();
        const { calorieTargetField } = settingsOf(cat, onChange);

        calorieTargetField.onUseSuggestion();

        expect(calorieTargetField.suggestion).toEqual({ status: 'suggested', kcal: 43, isEstimate: true });
        expect(onChange.mock.calls).toEqual([[{ ...cat, calorieTarget: 43 }]]);
    });

    it('changes nothing on Use with no Suggested calorie target', () => {
        const onChange = vi.fn();

        settingsOf(aCat({ pellets: PELLETS }), onChange).calorieTargetField.onUseSuggestion();

        expect(onChange).not.toHaveBeenCalled();
    });

    it("follows the grams typed and a Can step at once with each food's calories for the day", () => {
        const onChange = vi.fn<(cat: Cat) => void>();
        const { result, rerender } = renderHook(
            ({ cat }: { cat: Cat }) => useSettingsScreen(cat, CATALOG, onChange, vi.fn()),
            { initialProps: { cat: aCat({ pellets: PELLETS, wetFoods: [aWetFood({ foodId: 'wet' })] }) } },
        );

        result.current.pelletsGroup.onSetDailyGrams('pellets', '30');
        const [[typed]] = onChange.mock.calls;
        rerender({ cat: { ...typed, wetFoods: [aWetFood({ foodId: 'wet', dailyQuarterCans: 2 })] } });

        // 30 g at 1000 kcal/kg; half an 85 g Can at 1000 kcal/kg: 42.5 kcal.
        expect(result.current.pelletsGroup.foodsCalories).toEqual([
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

        result.current.pelletsGroup.onAddPellets('other-pellets');
        const [[added]] = onChange.mock.calls;
        rerender({ cat: added });
        expect(result.current.pelletsGroup.foodsCalories.map(({ foodId }) => foodId)).toEqual([
            'pellets',
            'other-pellets',
        ]);

        result.current.pelletsGroup.onRemovePellets('pellets');
        const [, [removed]] = onChange.mock.calls;
        rerender({ cat: removed });
        expect(result.current.pelletsGroup.foodsCalories.map(({ foodId }) => foodId)).toEqual(['other-pellets']);
    });

    it('sets the Morning share the slider gives', () => {
        const cat = aCat({ morningShare: 60, pellets: PELLETS });
        const onChange = vi.fn();

        settingsOf(cat, onChange).morningShareSlider.onChange('25');

        expect(onChange.mock.calls).toEqual([[{ ...cat, morningShare: 25 }]]);
    });

    it("gives the slider the Cat's Morning share, and labels its ends from it", () => {
        expect(settingsOf(aCat({ morningShare: 0 })).morningShareSlider).toMatchObject({
            morningShare: 0,
            ends: { morning: 'none', evening: 'all' },
        });
    });

    it('greys the slider out unless a food is served at both Meals', () => {
        const pellets = [aPellets({ foodId: 'pellets', dailyGrams: 30, servingTime: 'evening' })];
        const wetFoodAt = (servingTime: ServingTime) => [aWetFood({ foodId: 'wet', servingTime })];

        expect(settingsOf(aCat({ pellets, wetFoods: wetFoodAt('morning') })).morningShareSlider.isDisabled).toBe(true);
        expect(settingsOf(aCat({ pellets, wetFoods: wetFoodAt('both') })).morningShareSlider.isDisabled).toBe(false);
    });

    it('leaves the Cat as it is when the slider gives a value that is not a Morning share', () => {
        const onChange = vi.fn();

        settingsOf(aCat({ pellets: PELLETS }), onChange).morningShareSlider.onChange('33');

        expect(onChange).not.toHaveBeenCalled();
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
        const { pelletsGroup, calorieTargetField } = result.current;

        pelletsGroup.onChooseColumn('pellets', 'normal');
        rerender({ cat: picked });

        expect(pelletsGroup.guideCalories).toEqual([{ foodId: 'pellets', kcal: 50, isEstimate: false }]);
        expect(calorieTargetField.suggestion).toEqual({ status: 'suggested', kcal: 50, isEstimate: false });
        expect(result.current.pelletsGroup.guideCalories).toEqual([{ foodId: 'pellets', kcal: 62, isEstimate: false }]);
        expect(result.current.calorieTargetField.suggestion).toEqual({
            status: 'suggested',
            kcal: 62,
            isEstimate: false,
        });
    });
});
