import type { ReactNode } from 'react';
import type { GoogleAccount } from '@/use-cases/signIn/googleAccount';
import type { SignIn } from '@/domain/signIn/signIn';
import { SignInScreen } from '../SignInScreen/SignInScreen';
import { useSignIn } from '../useSignIn/useSignIn';

interface Props {
    account: GoogleAccount;
    home: (signIn: SignIn, signInAgain: () => Promise<void>) => ReactNode;
}

export function SignInGate({ account, home }: Props) {
    const { current, problem, handleSignIn, signInAgain } = useSignIn(account);

    return current === undefined ? (
        <SignInScreen problem={problem} onSignIn={handleSignIn} />
    ) : (
        home(current, signInAgain)
    );
}
