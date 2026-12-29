import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { Cat } from '@/domain/cat';
import { aCat } from '@/domain/mocks/aCat';
import { aFood } from '@/domain/mocks/aFood';
import { aPellets } from '@/domain/mocks/aPellets';
import { aWetFood } from '@/domain/mocks/aWetFood';
import { useSettingsScreen } from './useSettingsScreen';

// Every food is 1000 kcal/kg.
const CATALOG = [aFood({ id: 'pellets' }), aFood({ id: 'other-pellets' }), aFood({ id: 'wet', kind: 'wet' })];
const PELLETS = [aPellets({ foodId: 'pellets', column: 'low', dailyGrams: 50 })];
const TWO_PELLETS = [
    aPellets({ foodId: 'pellets', dailyGrams: 26 }),
    aPellets({ foodId: 'other-pellets', dailyGrams: 24 }),
];

describe('useSettingsScreen, the Day’s calories', () => {
    it("follows the grams, the Calorie target and a Can step at once with the Day's calories", () => {
        const onChange = vi.fn<(cat: Cat) => void>();
        const { result, rerender } = renderHook(
            ({ cat }: { cat: Cat }) => useSettingsScreen(cat, CATALOG, onChange, vi.fn()),
            { initialProps: { cat: aCat({ pellets: PELLETS, calorieTarget: 100 }) } },
        );
        const change = (type: (shown: typeof result.current) => void) => {
            type(result.current);
            rerender({ cat: onChange.mock.lastCall![0] });
            return result.current.day;
        };
        expect(result.current.day).toEqual({ kcal: 50, percentOfTarget: 50 });

        expect(change((shown) => shown.handleSetDailyGrams('pellets', '30'))).toEqual({
            kcal: 30,
            percentOfTarget: 30,
        });
        expect(change((shown) => shown.handleSetCalorieTarget('60'))).toEqual({ kcal: 30, percentOfTarget: 50 });
        expect(change((shown) => shown.handleSetCalorieTarget(''))).toEqual({ kcal: 30 });

        // Half an 85 g Can at 1000 kcal/kg adds 42.5 kcal.
        const [[typed]] = onChange.mock.calls;
        rerender({ cat: { ...typed, wetFoods: [aWetFood({ foodId: 'wet', dailyQuarterCans: 2 })] } });
        expect(result.current.day).toEqual({ kcal: 73, percentOfTarget: 73 });
    });

    it("follows a food removed at once with the Day's calories, and says nothing once none is left", () => {
        const onChange = vi.fn<(cat: Cat) => void>();
        const { result, rerender } = renderHook(
            ({ cat }: { cat: Cat }) => useSettingsScreen(cat, CATALOG, onChange, vi.fn()),
            { initialProps: { cat: aCat({ pellets: TWO_PELLETS }) } },
        );
        expect(result.current.day).toEqual({ kcal: 50 });

        result.current.handleRemovePellets('pellets');
        rerender({ cat: onChange.mock.lastCall![0] });
        expect(result.current.day).toEqual({ kcal: 24 });

        result.current.handleRemovePellets('other-pellets');
        rerender({ cat: onChange.mock.lastCall![0] });
        expect(result.current.day).toBeUndefined();
    });
});
