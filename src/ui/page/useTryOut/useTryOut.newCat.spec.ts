import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { aCat } from '@/domain/mocks/aCat';
import { aFood } from '@/domain/mocks/aFood';
import { aSettingsFile } from '@/domain/mocks/aSettingsFile';
import type { Cat } from '@/domain/cat/cat';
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

const renderWithNoCat = () =>
    renderHook(() =>
        useTryOut(
            memorySettingsStore(),
            { settingsFile: aSettingsFile({ cats: [] }), revision: undefined },
            CATALOG,
            () => Promise.resolve(),
        ),
    );

describe('useTryOut, for a new Cat', () => {
    it('moves its Calorie target when its Cans are stepped, as the mix moves toward the Wet food', () => {
        const { result } = renderWithNoCat();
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

    it('moves its Calorie target to the Suggested calorie target until its first Save', async () => {
        const { result } = renderWithNoCat();
        let added = aCat();
        act(() => {
            added = result.current.handleAddCat();
        });
        const weighed = (measuredWeightLb: number): Cat => ({
            ...added,
            measuredWeightLb,
            pellets: [aPellets({ foodId: 'a-food', column: 'low', dailyGrams: 46 })],
        });

        // The guide's 60 g at 13 lb and 40 g at 9 lb, at 1000 kcal per kg.
        act(() => result.current.handleChange(weighed(13)));
        expect(result.current.settingsFile.cats[0]).toMatchObject({ calorieTarget: 60 });
        act(() => result.current.handleChange(weighed(9)));
        expect(result.current.settingsFile.cats[0]).toMatchObject({ calorieTarget: 40 });
        act(() => result.current.unsavedBar.onSave());
        await waitFor(() => expect(result.current.isTryOut).toBe(false));

        act(() => result.current.handleChange({ ...weighed(13), calorieTarget: 40 }));
        expect(result.current.settingsFile.cats[0]).toMatchObject({ calorieTarget: 40 });
    });
});
