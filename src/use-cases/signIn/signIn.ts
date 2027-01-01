import { dateToSignInBy } from '@/domain/signIn/dateToSignInBy';
import type { SignIn } from '@/domain/signIn/signIn';
import type { GoogleAccount } from './googleAccount';

// The token Google gives stays with the account, which hands it to the calls that need it.
export const signIn = async (account: GoogleAccount, now: Date): Promise<SignIn> => {
    await account.requestAccess();
    return { signInBy: dateToSignInBy(now) };
};
