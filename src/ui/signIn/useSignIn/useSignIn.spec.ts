import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { GoogleAccount } from '@/use-cases/signIn/googleAccount';
import { fakeGoogleAccount } from '@/use-cases/signIn/mocks/fakeGoogleAccount';
import { useSignIn } from './useSignIn';

const signInWith = async (account: GoogleAccount) => {
    const { result } = renderHook(() => useSignIn(account));
    await act(async () => {
        result.current.handleSignIn();
        await Promise.resolve();
    });
    return result.current;
};

// A Sign-in is told from another by its date to sign in by: six months after the day it was made.
const signInOn = (day: Date): void => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(day);
};

afterEach(() => {
    vi.useRealTimers();
});

describe('useSignIn', () => {
    it('holds the sign-in once the Owner agrees in Google', async () => {
        const { current, problem } = await signInWith(fakeGoogleAccount({ agrees: true, token: 'token-1' }));

        expect(current).toBeDefined();
        expect(problem).toBeUndefined();
    });

    it("gives Google's problem when its window gives no access", async () => {
        const { current, problem } = await signInWith(
            fakeGoogleAccount({ agrees: false, problem: 'The window was closed.' }),
        );

        expect(current).toBeUndefined();
        expect(problem).toBe('The window was closed.');
    });

    it('says the sign-in failed when it fails in an unexpected way, and reports that error once', async () => {
        const reported = vi.fn();
        vi.stubGlobal('reportError', reported);
        const bug = new TypeError('bug');

        const { current, problem } = await signInWith(fakeGoogleAccount({ fails: bug }));

        expect(current).toBeUndefined();
        expect(problem).toBe('The sign-in failed. Try again.');
        expect(reported).toHaveBeenCalledOnce();
        expect(reported.mock.calls[0][0]).toBe(bug);
    });

    it("asks Google within the tap's handler, before any await, so Google may open its window", async () => {
        const account = fakeGoogleAccount({ agrees: true, token: 'token-1' });
        const { result } = renderHook(() => useSignIn(account));

        await act(async () => {
            result.current.handleSignIn();
            expect(account.requests).toBe(1);
            await Promise.resolve();
        });
    });

    it('clears the last problem when the Owner taps again', async () => {
        const account = fakeGoogleAccount({ agrees: false, problem: 'The window was closed.' }, { isWindowOpen: true });
        const { result } = renderHook(() => useSignIn(account));
        await act(async () => {
            result.current.handleSignIn();
            await Promise.resolve();
        });

        expect(result.current.problem).toBe('The window was closed.');

        await act(async () => {
            result.current.handleSignIn();
            await Promise.resolve();
        });

        expect(result.current.problem).toBeUndefined();
    });

    it('takes the new sign-in when the Owner signs in again from a signed-in page', async () => {
        const account = fakeGoogleAccount({ agrees: true, token: 'token-1' }, { agrees: true, token: 'token-2' });
        const { result } = renderHook(() => useSignIn(account));
        signInOn(new Date(2026, 11, 26));
        await act(async () => {
            result.current.handleSignIn();
            await Promise.resolve();
        });

        signInOn(new Date(2027, 0, 26));
        await act(() => result.current.signInAgain());

        expect(result.current.current).toEqual({ signInBy: new Date(2027, 6, 26) });
    });

    it("rejects with Google's problem and keeps the sign-in it holds when the new one gives no access", async () => {
        const account = fakeGoogleAccount(
            { agrees: true, token: 'token-1' },
            { agrees: false, problem: 'The window was closed.' },
        );
        const { result } = renderHook(() => useSignIn(account));
        signInOn(new Date(2026, 11, 26));
        await act(async () => {
            result.current.handleSignIn();
            await Promise.resolve();
        });

        signInOn(new Date(2027, 0, 26));
        await act(() => expect(result.current.signInAgain()).rejects.toThrow('The window was closed.'));

        expect(result.current.current).toEqual({ signInBy: new Date(2027, 5, 26) });
    });

    it("asks Google again within the tap's handler, before any await", async () => {
        const account = fakeGoogleAccount({ agrees: true, token: 'token-1' });
        const { result } = renderHook(() => useSignIn(account));

        await act(async () => {
            const again = result.current.signInAgain();
            expect(account.requests).toBe(1);
            await again;
        });
    });
});
