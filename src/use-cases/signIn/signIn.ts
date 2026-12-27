import { dateToSignInBy } from '@/domain/dateToSignInBy';
import type { GoogleAccount } from './googleAccount';

export interface SignIn {
    accessToken: string;
    signInBy: Date;
}

export const signIn = async (account: GoogleAccount, now: Date): Promise<SignIn> => ({
    accessToken: await account.requestAccess(),
    signInBy: dateToSignInBy(now),
});
