import { useState, type ReactNode } from 'react';
import { DomainError } from '@/domain/domainError';
import type { GoogleAccount } from '@/use-cases/signIn/googleAccount';
import { signIn, type SignIn } from '@/use-cases/signIn/signIn';
import { SignInScreen } from '../SignInScreen/SignInScreen';

interface Props {
    account: GoogleAccount;
    home: (signIn: SignIn) => ReactNode;
}

// The sign-in, token included, lives in this state only: a reload asks to sign in again.
export function SignInGate({ account, home }: Props) {
    const [current, setCurrent] = useState<SignIn | undefined>();
    const [problem, setProblem] = useState<string | undefined>();

    const handleSignIn = () => {
        void signIn(account, new Date()).then(setCurrent, (error: unknown) => {
            if (!(error instanceof DomainError)) {
                throw error;
            }
            setProblem(error.message);
        });
    };

    return current === undefined ? <SignInScreen problem={problem} onSignIn={handleSignIn} /> : home(current);
}
