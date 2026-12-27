import { useState, type ReactNode } from 'react';
import { SignInScreen } from '../SignInScreen/SignInScreen';

interface Props {
    home: ReactNode;
}

// Signing in is a stand-in for now: the button lets the owner in without asking Google.
export function SignInGate({ home }: Props) {
    const [isSignedIn, setIsSignedIn] = useState(false);
    const handleSignIn = () => setIsSignedIn(true);

    return isSignedIn ? home : <SignInScreen onSignIn={handleSignIn} />;
}
