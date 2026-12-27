import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { SignInGate } from './SignInGate';

const HOME = <p>What only the owner sees</p>;

describe('SignInGate', () => {
    it('shows only the mark and the sign-in button before sign-in', () => {
        render(<SignInGate home={HOME} />);

        expect(screen.getByRole('img', { name: 'Matagot' })).toBeDefined();
        expect(screen.getByRole('button', { name: 'Sign in with Google' })).toBeDefined();
        expect(screen.queryByRole('heading')).toBeNull();
        expect(screen.queryByText('What only the owner sees')).toBeNull();
    });

    it('opens the home screen once the owner signs in', async () => {
        render(<SignInGate home={HOME} />);

        await userEvent.click(screen.getByRole('button', { name: 'Sign in with Google' }));

        expect(screen.getByText('What only the owner sees')).toBeDefined();
        expect(screen.queryByRole('button', { name: 'Sign in with Google' })).toBeNull();
    });
});
