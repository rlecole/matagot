import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { DomainError } from '@/domain/domainError';
import { aCat } from '@/domain/mocks/aCat';
import { aSettingsFile } from '@/domain/mocks/aSettingsFile';
import { memorySettingsStore } from '@/use-cases/settings/mocks/memorySettingsStore';
import { useOpenSettings } from './useOpenSettings';

const CAT_A = aSettingsFile({ cats: [aCat({ id: 'cat-a', name: 'Cat A' })] });
const CAT_B = aSettingsFile({ cats: [aCat({ id: 'cat-b', name: 'Cat B' })] });
const signedIn = () => Promise.resolve();

const openWith = (store: ReturnType<typeof memorySettingsStore>, signInAgain = signedIn) =>
    renderHook(() => useOpenSettings(store, signInAgain));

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
            severalModifiedAt: undefined,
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

        await waitFor(() => expect(result.current.opening.kind).toBe('opened'));
        expect(result.current.opening).toMatchObject({
            saved: { settingsFile: CAT_B },
            severalModifiedAt: new Date('2026-12-20'),
        });
    });

    it('says there is no Settings file, and starts empty on request without creating one', async () => {
        const store = memorySettingsStore();
        const { result } = openWith(store);
        await waitFor(() => expect(result.current.opening.kind).toBe('none'));

        act(() => result.current.handleStartEmpty());

        expect(result.current.opening).toEqual({
            kind: 'opened',
            saved: { settingsFile: { formatVersion: 1, cats: [] }, revision: undefined },
            severalModifiedAt: undefined,
        });
        await expect(store.load()).resolves.toEqual({ kind: 'none' });
    });

    it.each(['unreadable', 'not Settings'] as const)('says a file that is %s cannot be read', async (content) => {
        const store = memorySettingsStore({ files: [{ modifiedAt: new Date('2026-12-01'), content }] });
        const { result } = openWith(store);

        await waitFor(() => expect(result.current.opening).toEqual({ kind: 'unreadable' }));
    });

    it("gives the store's problem when it cannot be reached", async () => {
        const { result } = openWith(memorySettingsStore({ failure: 'upstream' }));

        await waitFor(() =>
            expect(result.current.opening).toEqual({ kind: 'failed', problem: 'The store fails as upstream' }),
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

    it('still gives a problem to show when opening fails in an unexpected way', async () => {
        const { result } = openWith(memorySettingsStore({ failure: 'upstream' }), () =>
            Promise.reject(new TypeError('bug')),
        );
        await waitFor(() => expect(result.current.opening.kind).toBe('failed'));

        act(() => result.current.handleSignInAndRetry());

        await waitFor(() => expect(result.current.opening).not.toEqual({ kind: 'opening' }));
        const { opening } = result.current;
        const problem = opening.kind === 'failed' ? opening.problem : undefined;
        expect(problem).toBeTypeOf('string');
        expect(problem).not.toBe('bug');
    });
});
