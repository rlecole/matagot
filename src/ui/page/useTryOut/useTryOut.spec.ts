import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { Cat } from '@/domain/cat';
import { aCat } from '@/domain/mocks/aCat';
import { aFood } from '@/domain/mocks/aFood';
import { aSettingsFile } from '@/domain/mocks/aSettingsFile';
import { memorySettingsStore } from '@/infrastructure/memory/memorySettingsStore';
import { useTryOut } from './useTryOut';

const eatingCans = (id: string, eveningQuarterCans: number): Cat =>
    aCat({ id, wetFoods: [{ foodId: 'wet-food', morningQuarterCans: 0, eveningQuarterCans }] });
const SAVED = aSettingsFile({ cats: [eatingCans('cat-a', 2), eatingCans('cat-b', 2)] });

const CATALOG = [aFood({ guide: { columns: 'activity', rows: [{ lb: 9, grams: { low: 40 } }] } })];

const renderTryOut = (store = memorySettingsStore()) =>
    renderHook(() => useTryOut(store, { settingsFile: SAVED, revision: undefined }, CATALOG));

describe('useTryOut', () => {
    it("shows a step of one Cat's Cans at once, on that Cat only", () => {
        const { result } = renderTryOut();

        act(() => result.current.handleStepCans('cat-b', 'wet-food', 'evening', 'up'));

        expect(result.current.settingsFile).toEqual(
            aSettingsFile({ cats: [eatingCans('cat-a', 2), eatingCans('cat-b', 3)] }),
        );
    });

    it('shows a Cat changed on its settings screen at once, in its place', () => {
        const { result } = renderTryOut();

        act(() => result.current.handleChange({ ...eatingCans('cat-b', 2), portionSize: 81 }));

        expect(result.current.settingsFile).toEqual(
            aSettingsFile({ cats: [eatingCans('cat-a', 2), { ...eatingCans('cat-b', 2), portionSize: 81 }] }),
        );
        expect(result.current.isTryOut).toBe(true);
    });

    it('shows an added Cat after the others, as a try-out', () => {
        const { result } = renderTryOut();

        let added: Cat | undefined;
        act(() => {
            added = result.current.handleAddCat();
        });

        expect(added).toMatchObject({ id: 'cat-1', name: 'New cat', referenceWeightLb: 9 });
        expect(result.current.settingsFile.cats.map(({ id }) => id)).toEqual(['cat-a', 'cat-b', 'cat-1']);
        expect(result.current.settingsFile.cats[2]).toBe(added);
        expect(result.current.isTryOut).toBe(true);
    });

    it('gives each Cat added in one try-out its own id', () => {
        const { result } = renderTryOut();

        act(() => {
            result.current.handleAddCat();
        });
        act(() => {
            result.current.handleAddCat();
        });

        expect(result.current.settingsFile.cats.map(({ id }) => id)).toEqual(['cat-a', 'cat-b', 'cat-1', 'cat-2']);
    });

    it('shows the Cats without a removed one, as a try-out', () => {
        const { result } = renderTryOut();

        act(() => result.current.handleRemoveCat('cat-a'));

        expect(result.current.settingsFile).toEqual(aSettingsFile({ cats: [eatingCans('cat-b', 2)] }));
        expect(result.current.isTryOut).toBe(true);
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
        const store = memorySettingsStore();
        const { result } = renderTryOut(store);
        act(() => result.current.handleStepCans('cat-a', 'wet-food', 'evening', 'up'));

        act(() => result.current.handleSave());

        await waitFor(() => expect(result.current.isTryOut).toBe(false));
        await expect(store.load()).resolves.toMatchObject({
            settingsFile: aSettingsFile({ cats: [eatingCans('cat-a', 3), eatingCans('cat-b', 2)] }),
        });
    });

    it('stores the Settings file with an added Cat on Save', async () => {
        const store = memorySettingsStore();
        const { result } = renderTryOut(store);
        act(() => {
            result.current.handleAddCat();
        });

        act(() => result.current.handleSave());

        await waitFor(() => expect(result.current.isTryOut).toBe(false));
        const loaded = await store.load();
        expect(loaded.kind === 'found' && loaded.settingsFile.cats.map(({ id }) => id)).toEqual([
            'cat-a',
            'cat-b',
            'cat-1',
        ]);
    });

    it('stores the Settings file without a removed Cat on Save', async () => {
        const store = memorySettingsStore();
        const { result } = renderTryOut(store);
        act(() => result.current.handleRemoveCat('cat-a'));

        act(() => result.current.handleSave());

        await waitFor(() => expect(result.current.isTryOut).toBe(false));
        await expect(store.load()).resolves.toMatchObject({
            settingsFile: aSettingsFile({ cats: [eatingCans('cat-b', 2)] }),
        });
    });

    it('saves a later try-out over the Settings it saved before', async () => {
        const store = memorySettingsStore();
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
        const store = memorySettingsStore({ failure: 'upstream', failingCall: 'save' });
        const { result } = renderTryOut(store);
        act(() => result.current.handleStepCans('cat-a', 'wet-food', 'evening', 'up'));

        // The result does not change when a Save fails: a macrotask lets every step of the failed Save settle first.
        await act(async () => {
            result.current.handleSave();
            await new Promise((resolve) => setTimeout(resolve, 0));
        });

        expect(result.current.isTryOut).toBe(true);
        await expect(store.load()).resolves.toEqual({ kind: 'none' });
    });

    it('brings back the newly saved Settings on Cancel after a Save', async () => {
        const { result } = renderTryOut();
        act(() => result.current.handleStepCans('cat-a', 'wet-food', 'evening', 'up'));
        act(() => result.current.handleSave());
        await waitFor(() => expect(result.current.isTryOut).toBe(false));
        act(() => result.current.handleStepCans('cat-a', 'wet-food', 'evening', 'up'));

        act(() => result.current.handleCancel());

        expect(result.current.settingsFile).toEqual(
            aSettingsFile({ cats: [eatingCans('cat-a', 3), eatingCans('cat-b', 2)] }),
        );
    });

    it('keeps a step made while a Save is under way as a try-out once the Save is done', async () => {
        const store = memorySettingsStore();
        const { result } = renderTryOut(store);
        act(() => result.current.handleStepCans('cat-a', 'wet-food', 'evening', 'up'));

        act(() => {
            result.current.handleSave();
            result.current.handleStepCans('cat-b', 'wet-food', 'evening', 'up');
        });
        await waitFor(async () => expect(await store.load()).toHaveProperty('kind', 'found'));
        // The store holds the Save; a macrotask lets the hook take its result in.
        await act(async () => {
            await new Promise((resolve) => setTimeout(resolve, 0));
        });

        expect(result.current.isTryOut).toBe(true);
        expect(result.current.settingsFile).toEqual(
            aSettingsFile({ cats: [eatingCans('cat-a', 3), eatingCans('cat-b', 3)] }),
        );
    });

    it.each([
        { case: 'is done', store: () => memorySettingsStore() },
        { case: 'fails', store: () => memorySettingsStore({ failure: 'upstream', failingCall: 'save' }) },
    ])('is saving from Save until the Save $case', async ({ store }) => {
        const { result } = renderTryOut(store());
        act(() => result.current.handleStepCans('cat-a', 'wet-food', 'evening', 'up'));
        expect(result.current.isSaving).toBe(false);

        act(() => result.current.handleSave());
        expect(result.current.isSaving).toBe(true);

        await waitFor(() => expect(result.current.isSaving).toBe(false));
    });
});
