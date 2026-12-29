import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { aCat } from '@/domain/mocks/aCat';
import { aFood } from '@/domain/mocks/aFood';
import { aSettingsFile } from '@/domain/mocks/aSettingsFile';
import { aWetFood } from '@/domain/mocks/aWetFood';
import { memorySettingsStore } from '@/use-cases/settings/mocks/memorySettingsStore';
import { aPellets } from '@/domain/mocks/aPellets';
import { useTryOut } from './useTryOut';

const rowsGiving = (lightGrams: number, heavyGrams: number) => [
    { lb: 9, grams: { low: lightGrams } },
    { lb: 13, grams: { low: heavyGrams } },
];

// At 10.2 lb, 46 kcal of Pellets and 92 kcal of the Wet food.
const CATALOG = [
    aFood({ guide: { columns: 'activity', rows: rowsGiving(40, 60) } }),
    aFood({ id: 'a-wet-food', kind: 'wet', guide: { columns: 'activity', rows: rowsGiving(80, 120) } }),
];

describe('useTryOut, for a new Cat', () => {
    it('moves its Calorie target when its Cans are stepped, as the mix moves toward the Wet food', () => {
        const { result } = renderHook(() =>
            useTryOut(
                memorySettingsStore(),
                { settingsFile: aSettingsFile({ cats: [] }), revision: undefined },
                CATALOG,
                () => Promise.resolve(),
            ),
        );
        let added = aCat();
        act(() => {
            added = result.current.handleAddCat();
        });
        act(() =>
            result.current.handleChange({
                ...added,
                measuredWeightLb: 10.2,
                pellets: [aPellets({ foodId: 'a-food', column: 'low', dailyGrams: 0 })],
                wetFoods: [aWetFood({ column: 'low' })],
            }),
        );
        // With nothing served, the plain average of 46 and 92 kcal.
        expect(result.current.settingsFile.cats[0]).toHaveProperty('calorieTarget', 69);

        act(() => result.current.handleStepCans(added.id, { foodId: 'a-wet-food', direction: 'up' }));

        // The Pellets stay at 0 g: the day is the Wet food alone.
        expect(result.current.settingsFile.cats[0]).toHaveProperty('calorieTarget', 92);
    });
});
