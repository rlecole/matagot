import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { fakeGoogleAccount } from '@/use-cases/signIn/mocks/fakeGoogleAccount';
import type { SignIn } from '@/use-cases/signIn/signIn';
import { SignInGate } from './SignInGate';

const home = ({ accessToken }: SignIn) => <p>What only the owner sees, with {accessToken}</p>;
const AGREES = fakeGoogleAccount({ agrees: true, token: 'token-1' });

describe('SignInGate', () => {
    it('shows only the mark and the sign-in button before sign-in', () => {
        render(<SignInGate account={AGREES} home={home} />);

        expect(screen.getByRole('img', { name: 'Matagot' })).toBeDefined();
        expect(screen.getByRole('button', { name: 'Sign in with Google' })).toBeDefined();
        expect(screen.queryByRole('heading')).toBeNull();
        expect(screen.queryByText(/What only the owner sees/)).toBeNull();
    });

    it('opens the home screen with the sign-in once the owner agrees in Google', async () => {
        render(<SignInGate account={AGREES} home={home} />);

        await userEvent.click(screen.getByRole('button', { name: 'Sign in with Google' }));

        expect(screen.getByText('What only the owner sees, with token-1')).toBeDefined();
        expect(screen.queryByRole('button', { name: 'Sign in with Google' })).toBeNull();
    });

    it("stays on the sign-in screen with the problem when Google's window gives no access", async () => {
        const account = fakeGoogleAccount({ agrees: false, problem: 'The window was closed.' });
        render(<SignInGate account={account} home={home} />);

        await userEvent.click(screen.getByRole('button', { name: 'Sign in with Google' }));

        expect(screen.getByRole('alert').textContent).toBe('The window was closed.');
        expect(screen.getByRole('button', { name: 'Sign in with Google' })).toBeDefined();
        expect(screen.queryByText(/What only the owner sees/)).toBeNull();
    });
});
