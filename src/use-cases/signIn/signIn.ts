import { dateToSignInBy } from '@/domain/dateToSignInBy';
import type { SignIn } from '@/domain/signIn';
import type { GoogleAccount } from './googleAccount';

export const signIn = async (account: GoogleAccount, now: Date): Promise<SignIn> => ({
    accessToken: await account.requestAccess(),
    signInBy: dateToSignInBy(now),
});
