import { describe, expect, it } from 'vitest';
import { DomainError } from '@/domain/domainError';
import { fakeGoogleAccount } from './mocks/fakeGoogleAccount';
import { signIn } from './signIn';

const NOW = new Date(2026, 11, 26);

describe('signIn', () => {
    it('gives the access token and the date to sign in by once the Owner agrees', async () => {
        const account = fakeGoogleAccount({ agrees: true, token: 'token-1' });

        await expect(signIn(account, NOW)).resolves.toEqual({
            accessToken: 'token-1',
            signInBy: new Date(2027, 5, 26),
        });
    });

    it('rejects with the problem when Google gives no access', async () => {
        const account = fakeGoogleAccount({ agrees: false, problem: 'The window was closed.' });

        await expect(signIn(account, NOW)).rejects.toThrow(DomainError);
        await expect(signIn(account, NOW)).rejects.toMatchObject({
            kind: 'upstream',
            message: 'The window was closed.',
        });
    });
});
