import { useState, type ReactNode } from 'react';
import { SignInScreen } from '../SignInScreen/SignInScreen';

interface Props {
    home: ReactNode;
}

export function SignInGate({ home }: Props) {
    const [isSignedIn, setIsSignedIn] = useState(false);
    const handleSignIn = () => setIsSignedIn(true);

    return isSignedIn ? home : <SignInScreen onSignIn={handleSignIn} />;
}
