import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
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

describe('useSignIn', () => {
    it('holds the sign-in once the Owner agrees in Google', async () => {
        const { current, problem } = await signInWith(fakeGoogleAccount({ agrees: true, token: 'token-1' }));

        expect(current?.accessToken).toBe('token-1');
        expect(problem).toBeUndefined();
    });

    it("gives Google's problem when its window gives no access", async () => {
        const { current, problem } = await signInWith(
            fakeGoogleAccount({ agrees: false, problem: 'The window was closed.' }),
        );

        expect(current).toBeUndefined();
        expect(problem).toBe('The window was closed.');
    });

    it('still gives a problem to show when the sign-in fails in an unexpected way', async () => {
        const { current, problem } = await signInWith(fakeGoogleAccount({ fails: new TypeError('bug') }));

        expect(current).toBeUndefined();
        expect(problem).toBeTypeOf('string');
        expect(problem).not.toBe('bug');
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
        await act(async () => {
            result.current.handleSignIn();
            await Promise.resolve();
        });

        await act(() => result.current.signInAgain());

        expect(result.current.current?.accessToken).toBe('token-2');
    });

    it("rejects with Google's problem and keeps the sign-in it holds when the new one gives no access", async () => {
        const account = fakeGoogleAccount(
            { agrees: true, token: 'token-1' },
            { agrees: false, problem: 'The window was closed.' },
        );
        const { result } = renderHook(() => useSignIn(account));
        await act(async () => {
            result.current.handleSignIn();
            await Promise.resolve();
        });

        await act(() => expect(result.current.signInAgain()).rejects.toThrow('The window was closed.'));

        expect(result.current.current?.accessToken).toBe('token-1');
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
