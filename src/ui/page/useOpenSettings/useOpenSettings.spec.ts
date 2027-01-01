import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { DomainError } from '@/domain/domainError';
import { aCat } from '@/domain/mocks/aCat';
import { aFood } from '@/domain/mocks/aFood';
import { aSettingsFile } from '@/domain/mocks/aSettingsFile';
import { memorySettingsStore } from '@/use-cases/settings/mocks/memorySettingsStore';
import { useOpenSettings } from './useOpenSettings';

const CAT_A = aSettingsFile({ cats: [aCat({ id: 'cat-a', name: 'Cat A' })] });
const CAT_B = aSettingsFile({ cats: [aCat({ id: 'cat-b', name: 'Cat B' })] });
const signedIn = () => Promise.resolve();
const CATALOG = [aFood()];
const NOT_OPENED = { kind: 'failed', problem: 'The Settings file could not be opened. Try again.' };

const openWith = (store: ReturnType<typeof memorySettingsStore>, signInAgain = signedIn) =>
    renderHook(() => useOpenSettings(store, CATALOG, signInAgain));

describe('useOpenSettings', () => {
    it('is opening until the store answers, then holds the Settings read with their revision', async () => {
        const store = memorySettingsStore({ files: [{ modifiedAt: new Date('2026-12-01'), content: CAT_A }] });
        const { result } = openWith(store);
        expect(result.current.opening).toEqual({ kind: 'opening' });

        await waitFor(() => expect(result.current.opening.kind).toBe('opened'));
        const loaded = await store.load();
        expect(result.current.opening).toEqual({
            kind: 'opened',
            saved: { settingsFile: CAT_A, revision: loaded.kind === 'found' && loaded.revision },
        });
    });

    it('says when several Settings files exist, with the time of the one used, the most recent', async () => {
        const store = memorySettingsStore({
            files: [
                { modifiedAt: new Date('2026-12-01'), content: CAT_A },
                { modifiedAt: new Date('2026-12-20'), content: CAT_B },
            ],
        });
        const { result } = openWith(store);

        await waitFor(() => expect(result.current.opening.kind).toBe('oneOfSeveral'));
        expect(result.current.opening).toMatchObject({
            saved: { settingsFile: CAT_B },
            modifiedAt: new Date('2026-12-20'),
        });
    });

    it('says there is no Settings file, and starts empty on request without creating one', async () => {
        const store = memorySettingsStore();
        const { result } = openWith(store);
        await waitFor(() => expect(result.current.opening.kind).toBe('none'));

        act(() => result.current.handleStartEmpty());

        expect(result.current.opening).toEqual({
            kind: 'opened',
            saved: { settingsFile: { formatVersion: 7, cats: [] }, revision: undefined },
        });
        await expect(store.load()).resolves.toEqual({ kind: 'none' });
    });

    it('says a file cannot be read, and why', async () => {
        const store = memorySettingsStore({
            files: [{ modifiedAt: new Date('2026-12-01'), content: 'unreadable' }],
        });
        const { result } = openWith(store);

        await waitFor(() =>
            expect(result.current.opening).toEqual({
                kind: 'unreadable',
                reason: 'Settings file: the file is not JSON.',
            }),
        );
    });

    it.each(['upstream', 'unauthenticated'] as const)("gives the store's problem when it is %s", async (failure) => {
        const { result } = openWith(memorySettingsStore({ failure }));

        await waitFor(() =>
            expect(result.current.opening).toEqual({ kind: 'failed', problem: `The store fails as ${failure}` }),
        );
    });

    it('signs in again and reads the Settings once the store answers again', async () => {
        const store = memorySettingsStore({
            files: [{ modifiedAt: new Date('2026-12-01'), content: CAT_A }],
            failure: 'unauthenticated',
            failures: 1,
        });
        const signInAgain = vi.fn(signedIn);
        const { result } = openWith(store, signInAgain);
        await waitFor(() => expect(result.current.opening.kind).toBe('failed'));

        act(() => result.current.handleSignInAndRetry());

        expect(signInAgain).toHaveBeenCalledOnce();
        expect(result.current.opening).toEqual({ kind: 'opening' });
        await waitFor(() => expect(result.current.opening).toMatchObject({ saved: { settingsFile: CAT_A } }));
    });

    it("gives the sign-in's problem when signing in again fails", async () => {
        const { result } = openWith(memorySettingsStore({ failure: 'unauthenticated' }), () =>
            Promise.reject(new DomainError('upstream', 'The window was closed.')),
        );
        await waitFor(() => expect(result.current.opening.kind).toBe('failed'));

        act(() => result.current.handleSignInAndRetry());

        await waitFor(() =>
            expect(result.current.opening).toEqual({ kind: 'failed', problem: 'The window was closed.' }),
        );
    });

    it('says the Settings file could not be opened when a bug stops it, and reports that error once', async () => {
        const reported = vi.fn();
        vi.stubGlobal('reportError', reported);
        const bug = new TypeError('bug');

        const { result } = openWith(memorySettingsStore({ bug }));

        await waitFor(() => expect(result.current.opening).toEqual(NOT_OPENED));
        expect(reported).toHaveBeenCalledOnce();
        expect(reported.mock.calls[0][0]).toBe(bug);
    });

    it('says the same when a bug stops signing in again, and reports that error once', async () => {
        const reported = vi.fn();
        vi.stubGlobal('reportError', reported);
        const bug = new TypeError('bug');
        const { result } = openWith(memorySettingsStore({ failure: 'unauthenticated' }), () => Promise.reject(bug));
        await waitFor(() => expect(result.current.opening.kind).toBe('failed'));

        act(() => result.current.handleSignInAndRetry());

        await waitFor(() => expect(result.current.opening).toEqual(NOT_OPENED));
        expect(reported).toHaveBeenCalledOnce();
        expect(reported.mock.calls[0][0]).toBe(bug);
    });
});
