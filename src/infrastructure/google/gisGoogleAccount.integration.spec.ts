import { afterEach, describe, expect, it, vi } from 'vitest';
import { DomainError } from '@/domain/domainError';
import { gisGoogleAccount } from './gisGoogleAccount';
import { DRIVE_FILE_SCOPE, standInGoogle } from './mocks/standInGoogle';

const CLIENT_ID = 'client-1.apps.googleusercontent.com';

afterEach(() => {
    vi.unstubAllGlobals();
});

describe('gisGoogleAccount', () => {
    it('asks Google at once, with the client ID, for the files the page created and nothing else', async () => {
        const { google, asked } = standInGoogle({ token: 'token-1' });
        vi.stubGlobal('google', google);

        const access = gisGoogleAccount(CLIENT_ID).requestAccess();

        expect(asked).toMatchObject([
            {
                'client_id': CLIENT_ID,
                scope: DRIVE_FILE_SCOPE,
                'include_granted_scopes': false,
            },
        ]);
        await access;
    });

    it('holds the token of the latest access Google gave, for the calls to Drive', async () => {
        const account = gisGoogleAccount(CLIENT_ID);
        expect(account.accessToken()).toBeUndefined();

        vi.stubGlobal('google', standInGoogle({ token: 'token-1' }).google);
        await account.requestAccess();
        expect(account.accessToken()).toBe('token-1');

        vi.stubGlobal('google', standInGoogle({ token: 'token-2' }).google);
        await account.requestAccess();
        expect(account.accessToken()).toBe('token-2');
    });

    it("holds no token that came without access to the page's files, and keeps the one it held before", async () => {
        const withoutTheFiles = { token: 'token-2', grantedScope: 'https://www.googleapis.com/auth/drive.appdata' };
        const account = gisGoogleAccount(CLIENT_ID);

        vi.stubGlobal('google', standInGoogle(withoutTheFiles).google);
        await expect(account.requestAccess()).rejects.toThrow(DomainError);
        expect(account.accessToken()).toBeUndefined();

        vi.stubGlobal('google', standInGoogle({ token: 'token-1' }).google);
        await account.requestAccess();
        vi.stubGlobal('google', standInGoogle(withoutTheFiles).google);
        await expect(account.requestAccess()).rejects.toThrow(DomainError);
        expect(account.accessToken()).toBe('token-1');
    });

    it.each([
        { error: 'access_denied' },
        { token: '' },
        { token: 'token-1', grantedScope: 'https://www.googleapis.com/auth/drive.appdata' },
    ])(
        "rejects with an upstream problem when Google gives no token, or none for the page's files: %o",
        async (answer) => {
            vi.stubGlobal('google', standInGoogle(answer).google);

            await expect(gisGoogleAccount(CLIENT_ID).requestAccess()).rejects.toMatchObject({ kind: 'upstream' });
        },
    );

    it("rejects with an upstream problem when Google's script has not put its library on the page", async () => {
        vi.stubGlobal('google', { accounts: {} });

        const access = gisGoogleAccount(CLIENT_ID).requestAccess();

        await expect(access).rejects.toThrow(DomainError);
        await expect(access).rejects.toMatchObject({ kind: 'upstream' });
    });

    it('tells a blocked, a closed and any other window problem apart, so the Owner knows what to do', async () => {
        const problemWhen = async (windowProblem: string) => {
            vi.stubGlobal('google', standInGoogle({ windowProblem }).google);
            const problem: unknown = await gisGoogleAccount(CLIENT_ID)
                .requestAccess()
                .catch((error: unknown) => error);
            return problem instanceof DomainError ? problem.message : undefined;
        };

        const closed = await problemWhen('popup_closed');
        const blocked = await problemWhen('popup_failed_to_open');
        const other = await problemWhen('unknown');

        expect(closed).toBeTypeOf('string');
        expect(blocked).toBeTypeOf('string');
        expect(other).toBeTypeOf('string');
        expect(new Set([closed, blocked, other]).size).toBe(3);
    });
});
