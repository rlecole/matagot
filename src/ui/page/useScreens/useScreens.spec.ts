import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { aCat } from '@/domain/mocks/aCat';
import { aFood } from '@/domain/mocks/aFood';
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
        expect(result.current.openedCat).toBeUndefined();

        act(() => result.current.handleOpen('cat-b'));
        expect(result.current.openedCat?.id).toBe('cat-b');

        act(() => result.current.handleBack());
        expect(result.current.openedCat).toBeUndefined();
    });

    it('opens an added Cat, and shows the home screen after Cancel', () => {
        const { result } = renderScreens();

        act(() => result.current.handleAddAndOpenCat());
        expect(result.current.openedCat?.id).toBe('cat-1');
        expect(catIds(result.current.settingsFile.cats)).toEqual(['cat-a', 'cat-b', 'cat-1']);

        act(() => result.current.unsavedBar.onCancel());
        expect(result.current.openedCat).toBeUndefined();
    });

    it('shows the home screen without a removed Cat, and stays on it when Cancel brings the Cat back', () => {
        const { result } = renderScreens();
        act(() => result.current.handleOpen('cat-a'));

        act(() => result.current.handleRemoveAndShowHome('cat-a'));
        expect(result.current.openedCat).toBeUndefined();
        expect(catIds(result.current.settingsFile.cats)).toEqual(['cat-b']);

        act(() => result.current.unsavedBar.onCancel());
        expect(result.current.openedCat).toBeUndefined();
        expect(catIds(result.current.settingsFile.cats)).toEqual(['cat-a', 'cat-b']);
    });

    it('opens an added Cat under an identifier of no saved Cat, even one removed in the Try-out', () => {
        const { result } = renderScreens(aSettingsFile({ cats: [aCat({ id: 'cat-1' })] }));
        act(() => result.current.handleRemoveAndShowHome('cat-1'));

        act(() => result.current.handleAddAndOpenCat());

        expect(result.current.openedCat?.id).toBe('cat-2');
    });
});
