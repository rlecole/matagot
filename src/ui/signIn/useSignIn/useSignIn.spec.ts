import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { DomainError } from '@/domain/domainError';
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
        const { current, problem } = await signInWith({ requestAccess: () => Promise.reject(new TypeError('bug')) });

        expect(current).toBeUndefined();
        expect(problem).toBeTypeOf('string');
        expect(problem).not.toBe('bug');
    });

    it("asks Google within the tap's handler, before any await, so Google may open its window", async () => {
        let isAskedWithinTheTap = false;
        const account = fakeGoogleAccount({ agrees: true, token: 'token-1' });
        const { result } = renderHook(() =>
            useSignIn({
                requestAccess: () => {
                    isAskedWithinTheTap = true;
                    return account.requestAccess();
                },
            }),
        );

        await act(async () => {
            result.current.handleSignIn();
            expect(isAskedWithinTheTap).toBe(true);
            await Promise.resolve();
        });
    });

    it('clears the last problem when the Owner taps again', async () => {
        let taps = 0;
        const requestAccess = () =>
            (taps += 1) === 1
                ? Promise.reject(new DomainError('upstream', 'The window was closed.'))
                : new Promise<string>(() => undefined);
        const { result } = renderHook(() => useSignIn({ requestAccess }));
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
});
