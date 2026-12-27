import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { Cat } from '@/domain/cat';
import { aCat } from '@/domain/mocks/aCat';
import { aSettingsFile } from '@/domain/mocks/aSettingsFile';
import { inMemorySettingsStore } from '@/use-cases/settings/mocks/inMemorySettingsStore';
import { useTryOut } from './useTryOut';

const eatingCans = (id: string, eveningQuarterCans: number): Cat =>
    aCat({ id, wetFoods: [{ foodId: 'wet-food', morningQuarterCans: 0, eveningQuarterCans }] });
const SAVED = aSettingsFile({ cats: [eatingCans('cat-a', 2), eatingCans('cat-b', 2)] });

const renderTryOut = (store = inMemorySettingsStore()) =>
    renderHook(() => useTryOut(store, { settingsFile: SAVED, revision: undefined }));

describe('useTryOut', () => {
    it("shows a step of one Cat's Cans at once, on that Cat only", () => {
        const { result } = renderTryOut();

        act(() => result.current.handleStepCans('cat-b', 'wet-food', 'evening', 'up'));

        expect(result.current.settingsFile).toEqual(
            aSettingsFile({ cats: [eatingCans('cat-a', 2), eatingCans('cat-b', 3)] }),
        );
    });

    it('holds a try-out once a Can amount differs from the saved Settings, and none once they match again', () => {
        const { result } = renderTryOut();
        expect(result.current.isTryOut).toBe(false);

        act(() => result.current.handleStepCans('cat-a', 'wet-food', 'evening', 'up'));
        expect(result.current.isTryOut).toBe(true);

        act(() => result.current.handleStepCans('cat-a', 'wet-food', 'evening', 'down'));
        expect(result.current.isTryOut).toBe(false);
    });

    it('brings back the saved Settings on Cancel', () => {
        const { result } = renderTryOut();
        act(() => result.current.handleStepCans('cat-a', 'wet-food', 'evening', 'up'));

        act(() => result.current.handleCancel());

        expect(result.current.settingsFile).toEqual(SAVED);
        expect(result.current.isTryOut).toBe(false);
    });

    it('stores the try-out on Save, then holds no try-out', async () => {
        const store = inMemorySettingsStore();
        const { result } = renderTryOut(store);
        act(() => result.current.handleStepCans('cat-a', 'wet-food', 'evening', 'up'));

        act(() => result.current.handleSave());

        await waitFor(() => expect(result.current.isTryOut).toBe(false));
        await expect(store.load()).resolves.toMatchObject({
            settingsFile: aSettingsFile({ cats: [eatingCans('cat-a', 3), eatingCans('cat-b', 2)] }),
        });
    });

    it('saves a later try-out over the Settings it saved before', async () => {
        const store = inMemorySettingsStore();
        const { result } = renderTryOut(store);
        for (const catId of ['cat-a', 'cat-b']) {
            act(() => result.current.handleStepCans(catId, 'wet-food', 'evening', 'up'));
            act(() => result.current.handleSave());
            await waitFor(() => expect(result.current.isTryOut).toBe(false));
        }

        await expect(store.load()).resolves.toMatchObject({
            settingsFile: aSettingsFile({ cats: [eatingCans('cat-a', 3), eatingCans('cat-b', 3)] }),
        });
    });

    it('keeps the try-out on screen when the Save fails', async () => {
        const store = inMemorySettingsStore({ failure: 'upstream', failingCall: 'save' });
        const { result } = renderTryOut(store);
        act(() => result.current.handleStepCans('cat-a', 'wet-food', 'evening', 'up'));

        await act(async () => {
            result.current.handleSave();
            await Promise.resolve();
        });

        expect(result.current.isTryOut).toBe(true);
        await expect(store.load()).resolves.toEqual({ kind: 'none' });
    });
});
