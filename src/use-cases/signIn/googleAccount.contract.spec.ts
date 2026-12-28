import { afterEach, describe, expect, it, vi } from 'vitest';
import { DomainError } from '@/domain/domainError';
import { gisGoogleAccount } from '@/infrastructure/google/gisGoogleAccount';
import { standInGoogle } from '@/infrastructure/google/mocks/standInGoogle';
import type { GoogleAccount } from './googleAccount';
import { fakeGoogleAccount } from './mocks/fakeGoogleAccount';

type Answer = { agrees: true; token: string } | { agrees: false; window: 'popup_closed' | 'popup_failed_to_open' };

const IMPLEMENTATIONS: { name: string; accountWhere: (answer: Answer) => GoogleAccount }[] = [
    {
        name: 'the fake',
        accountWhere: (answer) =>
            fakeGoogleAccount(answer.agrees ? answer : { agrees: false, problem: `Google: ${answer.window}` }),
    },
    {
        name: 'Google Identity Services',
        accountWhere: (answer) => {
            vi.stubGlobal('google', standInGoogle(answer.agrees ? answer : { windowProblem: answer.window }).google);
            return gisGoogleAccount('client-1.apps.googleusercontent.com');
        },
    },
];

afterEach(() => {
    vi.unstubAllGlobals();
});

describe.each(IMPLEMENTATIONS)('GoogleAccount: $name', ({ accountWhere }) => {
    it('gives the access token once the Owner agrees', async () => {
        await expect(accountWhere({ agrees: true, token: 'token-1' }).requestAccess()).resolves.toBe('token-1');
    });

    it.each(['popup_closed', 'popup_failed_to_open'] as const)(
        'rejects with an upstream problem when the window ends with %s',
        async (window) => {
            const access = accountWhere({ agrees: false, window }).requestAccess();

            await expect(access).rejects.toThrow(DomainError);
            await expect(access).rejects.toMatchObject({ kind: 'upstream' });
        },
    );
});
