import { useState } from 'react';
import { problemOnceReported } from '@/ui/common/problemOnceReported';
import type { GoogleAccount } from '@/use-cases/signIn/googleAccount';
import type { SignIn } from '@/domain/signIn/signIn';
import { signIn } from '@/use-cases/signIn/signIn';

const UNEXPECTED = 'The sign-in failed. Try again.';

// The Sign-in lives in this state only, and its token in the account only: a reload asks to sign in again.
export const useSignIn = (account: GoogleAccount) => {
    const [current, setCurrent] = useState<SignIn | undefined>();
    const [problem, setProblem] = useState<string | undefined>();

    // Google opens its window only from a tap: the request starts before any await.
    const handleSignIn = () => {
        setProblem(undefined);
        signIn(account, new Date()).then(setCurrent, (error: unknown) => {
            setProblem(problemOnceReported(error, UNEXPECTED));
        });
    };

    // For a page already signed in, when Drive needs a new token. Google opens its window only from a tap: a caller
    // calls it from the tap's handler, before any await of its own.
    const signInAgain = async (): Promise<void> => {
        setCurrent(await signIn(account, new Date()));
    };

    return { current, problem, handleSignIn, signInAgain };
};
