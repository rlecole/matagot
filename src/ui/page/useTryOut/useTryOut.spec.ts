import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { CanStep } from '@/domain/cat/cans';
import type { Cat } from '@/domain/cat/cat';
import { DomainError } from '@/domain/domainError';
import { aCat } from '@/domain/mocks/aCat';
import { aFood } from '@/domain/mocks/aFood';
import { aWetFood } from '@/domain/mocks/aWetFood';
import { aSettingsFile } from '@/domain/mocks/aSettingsFile';
import { memorySettingsStore } from '@/use-cases/settings/mocks/memorySettingsStore';
import { theRevisionSaved } from '@/use-cases/settings/mocks/theRevisionSaved';
import { aPellets } from '@/domain/mocks/aPellets';
import { useTryOut } from './useTryOut';

const eatingCans = (id: string, dailyQuarterCans: number, fields: Partial<Cat> = {}): Cat =>
    aCat({ id, wetFoods: [aWetFood({ foodId: 'wet-food', dailyQuarterCans })], ...fields });
const SAVED = aSettingsFile({ cats: [eatingCans('cat-a', 2), eatingCans('cat-b', 2)] });

const CATALOG = [
    aFood({
        guide: {
            columns: 'activity',
            rows: [
                { lb: 9, grams: { low: 40 } },
                { lb: 13, grams: { low: 60 } },
            ],
        },
    }),
];

const ONE_MORE: CanStep = { foodId: 'wet-food', direction: 'up' };

const signedIn = () => Promise.resolve();

const renderTryOut = (store = memorySettingsStore(), revision?: string, signInAgain = signedIn) =>
    renderHook(() => useTryOut(store, { settingsFile: SAVED, revision }, CATALOG, signInAgain));

// The result does not change when a Save fails: a macrotask lets every step of the failed Save settle first.
const settle = () => act(() => new Promise((resolve) => setTimeout(resolve, 0)));

describe('useTryOut', () => {
    it("shows a step of one Cat's Cans at once, on that Cat only", () => {
        const { result } = renderTryOut();

        act(() => result.current.handleStepCans('cat-b', ONE_MORE));

        expect(result.current.settingsFile).toEqual(
            aSettingsFile({ cats: [eatingCans('cat-a', 2), eatingCans('cat-b', 3)] }),
        );
    });

    it('shows a Cat changed on its settings screen at once, in its place', () => {
        const { result } = renderTryOut();

        act(() => result.current.handleChange(eatingCans('cat-b', 2, { morningShare: 60 })));

        expect(result.current.settingsFile).toEqual(
            aSettingsFile({ cats: [eatingCans('cat-a', 2), eatingCans('cat-b', 2, { morningShare: 60 })] }),
        );
        expect(result.current.isTryOut).toBe(true);
    });

    it('shows an added Cat after the others, as a try-out', () => {
        const { result } = renderTryOut();

        let added: Cat | undefined;
        act(() => {
            added = result.current.handleAddCat();
        });

        expect(added).toMatchObject({ id: 'cat-1', name: 'New cat' });
        expect(result.current.settingsFile.cats.map(({ id }) => id)).toEqual(['cat-a', 'cat-b', 'cat-1']);
        expect(result.current.settingsFile.cats[2]).toBe(added);
        expect(result.current.isTryOut).toBe(true);
    });

    it("moves a new Cat's Calorie target to the Suggested calorie target until its first Save", async () => {
        const { result } = renderTryOut();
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
        expect(result.current.settingsFile.cats[2]).toMatchObject({ calorieTarget: 60 });
        act(() => result.current.handleChange(weighed(9)));
        expect(result.current.settingsFile.cats[2]).toMatchObject({ calorieTarget: 40 });
        act(() => result.current.handleSave());
        await waitFor(() => expect(result.current.isTryOut).toBe(false));

        act(() => result.current.handleChange({ ...weighed(13), calorieTarget: 40 }));
        expect(result.current.settingsFile.cats[2]).toMatchObject({ calorieTarget: 40 });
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

        act(() => result.current.handleStepCans('cat-a', ONE_MORE));
        expect(result.current.isTryOut).toBe(true);

        act(() => result.current.handleStepCans('cat-a', { ...ONE_MORE, direction: 'down' }));
        expect(result.current.isTryOut).toBe(false);
    });

    it('brings back the saved Settings on Cancel', () => {
        const { result } = renderTryOut();
        act(() => result.current.handleStepCans('cat-a', ONE_MORE));

        act(() => result.current.handleCancel());

        expect(result.current.settingsFile).toEqual(SAVED);
        expect(result.current.isTryOut).toBe(false);
    });

    it('stores the try-out on Save, then holds no try-out', async () => {
        const store = memorySettingsStore();
        const { result } = renderTryOut(store);
        act(() => result.current.handleStepCans('cat-a', ONE_MORE));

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
            act(() => result.current.handleStepCans(catId, ONE_MORE));
            act(() => result.current.handleSave());
            await waitFor(() => expect(result.current.isTryOut).toBe(false));
        }

        await expect(store.load()).resolves.toMatchObject({
            settingsFile: aSettingsFile({ cats: [eatingCans('cat-a', 3), eatingCans('cat-b', 3)] }),
        });
    });

    it("keeps the try-out on screen when the Save fails, with the store's problem", async () => {
        const store = memorySettingsStore({ failure: 'upstream', failingCall: 'save' });
        const { result } = renderTryOut(store);
        act(() => result.current.handleStepCans('cat-a', ONE_MORE));

        act(() => result.current.handleSave());
        await settle();

        expect(result.current.isTryOut).toBe(true);
        expect(result.current.problem).toBe('The store fails as upstream');
        await expect(store.load()).resolves.toEqual({ kind: 'none' });
    });

    it("drops the failed Save's problem with the try-out on Cancel", async () => {
        const { result } = renderTryOut(memorySettingsStore({ failure: 'upstream', failingCall: 'save' }));
        act(() => result.current.handleStepCans('cat-a', ONE_MORE));
        act(() => result.current.handleSave());
        await settle();

        act(() => result.current.handleCancel());

        expect(result.current.problem).toBeUndefined();
    });

    it('signs in again and saves the try-out kept after a failed Save', async () => {
        const store = memorySettingsStore({ failure: 'unauthenticated', failingCall: 'save', failures: 1 });
        const signInAgain = vi.fn(signedIn);
        const { result } = renderTryOut(store, undefined, signInAgain);
        act(() => result.current.handleStepCans('cat-a', ONE_MORE));
        act(() => result.current.handleSave());
        await settle();

        act(() => result.current.handleSignInAndSave());

        expect(signInAgain).toHaveBeenCalledOnce();
        await waitFor(() => expect(result.current.isTryOut).toBe(false));
        expect(result.current.problem).toBeUndefined();
        await expect(store.load()).resolves.toMatchObject({
            settingsFile: aSettingsFile({ cats: [eatingCans('cat-a', 3), eatingCans('cat-b', 2)] }),
        });
    });

    it("keeps the try-out with the sign-in's problem when signing in again fails", async () => {
        const store = memorySettingsStore({ failure: 'unauthenticated', failingCall: 'save' });
        const { result } = renderTryOut(store, undefined, () =>
            Promise.reject(new DomainError('upstream', 'The window was closed.')),
        );
        act(() => result.current.handleStepCans('cat-a', ONE_MORE));

        act(() => result.current.handleSignInAndSave());
        await settle();

        expect(result.current.isTryOut).toBe(true);
        expect(result.current.problem).toBe('The window was closed.');
    });

    it('still gives a problem to show when the Save fails in an unexpected way', async () => {
        const { result } = renderTryOut(memorySettingsStore(), undefined, () => Promise.reject(new TypeError('bug')));

        act(() => result.current.handleSignInAndSave());
        await settle();

        expect(result.current.problem).toMatch(/\S/);
        expect(result.current.problem).not.toContain('bug');
    });

    it('loads the latest Settings when a Save is refused as changed elsewhere, and saves over them next', async () => {
        const store = memorySettingsStore();
        const opened = await theRevisionSaved(store, SAVED);
        const latest = aSettingsFile({ cats: [eatingCans('cat-a', 4)] });
        await store.save(latest, opened);
        const { result } = renderTryOut(store, opened);
        act(() => result.current.handleStepCans('cat-a', ONE_MORE));

        act(() => result.current.handleSave());
        await waitFor(() => expect(result.current.isChangedElsewhere).toBe(true));

        expect(result.current.settingsFile).toEqual(latest);
        expect(result.current.isTryOut).toBe(false);
        act(() => result.current.handleStepCans('cat-a', ONE_MORE));
        act(() => result.current.handleSave());
        await waitFor(() => expect(result.current.isTryOut).toBe(false));
        expect(result.current.isChangedElsewhere).toBe(false);
        await expect(store.load()).resolves.toMatchObject({
            settingsFile: aSettingsFile({ cats: [eatingCans('cat-a', 5)] }),
        });
    });

    it('starts from no Cat, with no file to save over, when the Settings file was deleted elsewhere', async () => {
        const store = memorySettingsStore();
        const { result } = renderTryOut(store, 'revision-opened');
        act(() => result.current.handleStepCans('cat-a', ONE_MORE));

        act(() => result.current.handleSave());
        await waitFor(() => expect(result.current.isChangedElsewhere).toBe(true));

        expect(result.current.settingsFile).toEqual(aSettingsFile({ cats: [] }));
        act(() => {
            result.current.handleAddCat();
        });
        act(() => result.current.handleSave());
        await waitFor(() => expect(result.current.isTryOut).toBe(false));
        await expect(store.load()).resolves.toHaveProperty('kind', 'found');
    });

    it('says the Settings file cannot be read, with no problem to retry, when a refused Save finds it so', async () => {
        const store = memorySettingsStore({ files: [{ modifiedAt: new Date('2026-12-01'), content: SAVED }] });
        const opened = await store.load();
        store.addFile({ modifiedAt: new Date('2026-12-20'), content: 'unreadable' });
        const { result } = renderTryOut(store, opened.kind === 'found' ? opened.revision : undefined);
        act(() => result.current.handleStepCans('cat-a', ONE_MORE));
        expect(result.current.isUnreadable).toBe(false);

        act(() => result.current.handleSave());
        await waitFor(() => expect(result.current.isUnreadable).toBe(true));

        expect(result.current.problem).toBeUndefined();
        expect(result.current.isChangedElsewhere).toBe(false);
    });

    it('brings back the newly saved Settings on Cancel after a Save', async () => {
        const { result } = renderTryOut();
        act(() => result.current.handleStepCans('cat-a', ONE_MORE));
        act(() => result.current.handleSave());
        await waitFor(() => expect(result.current.isTryOut).toBe(false));
        act(() => result.current.handleStepCans('cat-a', ONE_MORE));

        act(() => result.current.handleCancel());

        expect(result.current.settingsFile).toEqual(
            aSettingsFile({ cats: [eatingCans('cat-a', 3), eatingCans('cat-b', 2)] }),
        );
    });

    it('keeps a step made while a Save is under way as a try-out once the Save is done', async () => {
        const store = memorySettingsStore();
        const { result } = renderTryOut(store);
        act(() => result.current.handleStepCans('cat-a', ONE_MORE));

        act(() => {
            result.current.handleSave();
            result.current.handleStepCans('cat-b', ONE_MORE);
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
        act(() => result.current.handleStepCans('cat-a', ONE_MORE));
        expect(result.current.isSaving).toBe(false);

        act(() => result.current.handleSave());
        expect(result.current.isSaving).toBe(true);

        await waitFor(() => expect(result.current.isSaving).toBe(false));
    });
});
