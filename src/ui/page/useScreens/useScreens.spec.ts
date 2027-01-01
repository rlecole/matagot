import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { aCat } from '@/domain/mocks/aCat';
import { aFood } from '@/domain/mocks/aFood';
import { aWetFood } from '@/domain/mocks/aWetFood';
import { aSettingsFile } from '@/domain/mocks/aSettingsFile';
import { memorySettingsStore } from '@/use-cases/settings/mocks/memorySettingsStore';
import { useScreens } from './useScreens';

const SAVED = aSettingsFile({ cats: [aCat({ id: 'cat-a' }), aCat({ id: 'cat-b' })] });

const renderScreens = (settingsFile = SAVED) =>
    renderHook(() =>
        useScreens(memorySettingsStore(), { settingsFile, revision: undefined }, [aFood()], () => Promise.resolve()),
    );

const catIds = (cats: readonly { id: string }[]) => cats.map(({ id }) => id);

describe('useScreens', () => {
    it('shows the home screen until a Cat is opened, and again after Back', () => {
        const { result } = renderScreens();
        expect(result.current.settingsScreen).toBeUndefined();

        act(() => result.current.homeScreen.onEdit('cat-b'));
        expect(result.current.settingsScreen?.cat.id).toBe('cat-b');

        act(() => result.current.settingsScreen?.onBack());
        expect(result.current.settingsScreen).toBeUndefined();
    });

    it('opens an added Cat, and shows the home screen after Cancel', () => {
        const { result } = renderScreens();

        act(() => result.current.homeScreen.onAddCat());
        expect(result.current.settingsScreen?.cat.id).toBe('cat-1');
        expect(catIds(result.current.homeScreen.cats)).toEqual(['cat-a', 'cat-b', 'cat-1']);

        act(() => result.current.unsavedBar.onCancel());
        expect(result.current.settingsScreen).toBeUndefined();
    });

    it('shows the home screen without a removed Cat, and stays on it when Cancel brings the Cat back', () => {
        const { result } = renderScreens();
        act(() => result.current.homeScreen.onEdit('cat-a'));

        act(() => result.current.settingsScreen?.onRemove());
        expect(result.current.settingsScreen).toBeUndefined();
        expect(catIds(result.current.homeScreen.cats)).toEqual(['cat-b']);

        act(() => result.current.unsavedBar.onCancel());
        expect(result.current.settingsScreen).toBeUndefined();
        expect(catIds(result.current.homeScreen.cats)).toEqual(['cat-a', 'cat-b']);
    });

    it('opens an added Cat under an identifier of no saved Cat, even one removed in the Try-out', () => {
        const { result } = renderScreens(aSettingsFile({ cats: [aCat({ id: 'cat-1' })] }));
        act(() => result.current.homeScreen.onEdit('cat-1'));
        act(() => result.current.settingsScreen?.onRemove());

        act(() => result.current.homeScreen.onAddCat());

        expect(result.current.settingsScreen?.cat.id).toBe('cat-2');
    });

    it("steps the open Cat's Cans only, from the settings screen", () => {
        const wetFoods = [aWetFood({ foodId: 'wet-food', dailyQuarterCans: 2 })];
        const { result } = renderScreens(
            aSettingsFile({ cats: [aCat({ id: 'cat-a', wetFoods }), aCat({ id: 'cat-b', wetFoods })] }),
        );
        act(() => result.current.homeScreen.onEdit('cat-b'));

        act(() => result.current.settingsScreen?.onStepCans({ foodId: 'wet-food', direction: 'up' }));

        expect(result.current.homeScreen.cats.map((cat) => cat.wetFoods[0]?.dailyQuarterCans)).toEqual([2, 3]);
    });
});
