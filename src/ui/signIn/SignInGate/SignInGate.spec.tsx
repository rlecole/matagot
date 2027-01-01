import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { fakeGoogleAccount } from '@/use-cases/signIn/mocks/fakeGoogleAccount';
import type { SignIn } from '@/domain/signIn/signIn';
import { SignInGate } from './SignInGate';

const home = () => <p>What only the owner sees</p>;
const AGREES = fakeGoogleAccount({ agrees: true, token: 'token-1' });

afterEach(() => {
    vi.useRealTimers();
});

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

        expect(screen.getByText('What only the owner sees')).toBeDefined();
        expect(screen.queryByRole('button', { name: 'Sign in with Google' })).toBeNull();
    });

    it('gives the home screen the date to sign in by of this sign-in', async () => {
        vi.useFakeTimers({ toFake: ['Date'] });
        vi.setSystemTime(new Date(2026, 11, 26));
        const showDate = ({ signInBy }: SignIn) => (
            <p>{`Sign in by ${signInBy.getFullYear()}-${signInBy.getMonth() + 1}-${signInBy.getDate()}`}</p>
        );
        render(<SignInGate account={AGREES} home={showDate} />);

        await userEvent.click(screen.getByRole('button', { name: 'Sign in with Google' }));

        expect(screen.getByText('Sign in by 2027-6-26')).toBeDefined();
    });

    it("stays on the sign-in screen with the problem when Google's window gives no access", async () => {
        const account = fakeGoogleAccount({ agrees: false, problem: 'The window was closed.' });
        render(<SignInGate account={account} home={home} />);

        await userEvent.click(screen.getByRole('button', { name: 'Sign in with Google' }));

        expect(screen.getByRole('alert').textContent).toBe('The window was closed.');
        expect(screen.getByRole('button', { name: 'Sign in with Google' })).toBeDefined();
        expect(screen.queryByText(/What only the owner sees/)).toBeNull();
    });

    it('gives the home screen a way to sign in again, which takes the new sign-in', async () => {
        vi.useFakeTimers({ toFake: ['Date'] });
        vi.setSystemTime(new Date(2026, 11, 26));
        const account = fakeGoogleAccount({ agrees: true, token: 'token-1' }, { agrees: true, token: 'token-2' });
        const signInAgainAt = ({ signInBy }: SignIn, signInAgain: () => Promise<void>) => (
            <button type="button" onClick={() => void signInAgain()}>
                {`Sign in by month ${signInBy.getMonth() + 1}`}
            </button>
        );
        render(<SignInGate account={account} home={signInAgainAt} />);
        await userEvent.click(screen.getByRole('button', { name: 'Sign in with Google' }));
        vi.setSystemTime(new Date(2027, 0, 26));

        await userEvent.click(screen.getByRole('button', { name: 'Sign in by month 6' }));

        expect(await screen.findByRole('button', { name: 'Sign in by month 7' })).toBeDefined();
    });
});
