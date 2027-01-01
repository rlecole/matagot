import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DomainError } from '@/domain/domainError';
import { aFood } from '@/domain/mocks/aFood';
import { aSettingsFile } from '@/domain/mocks/aSettingsFile';
import { memorySettingsStore } from '@/use-cases/settings/mocks/memorySettingsStore';
import { fakeGoogleAccount } from '@/use-cases/signIn/mocks/fakeGoogleAccount';
import { App } from './App';

const AGREES = fakeGoogleAccount({ agrees: true, token: 'token-1' });

afterEach(() => {
    vi.useRealTimers();
});

describe('App', () => {
    it('shows on the home screen the day it is drawn and the date to sign in by', async () => {
        vi.useFakeTimers({ toFake: ['Date'] });
        vi.setSystemTime(new Date(2026, 11, 25));
        const store = memorySettingsStore({ files: [{ modifiedAt: new Date(2026, 11, 1), content: aSettingsFile() }] });
        render(<App account={AGREES} store={store} catalog={[aFood()]} />);
        // The page stayed on the sign-in screen overnight.
        vi.setSystemTime(new Date(2026, 11, 26));

        await userEvent.click(screen.getByRole('button', { name: 'Sign in with Google' }));

        expect(await screen.findByText('Saturday, December 26')).toBeDefined();
        expect(screen.getByText(/June 26, 2027/)).toBeDefined();
    });

    it('takes a new Sign-in when the Owner tries again after the Settings file did not open', async () => {
        vi.useFakeTimers({ toFake: ['Date'] });
        vi.setSystemTime(new Date(2026, 11, 26));
        const account = fakeGoogleAccount({ agrees: true, token: 'token-1' }, { agrees: true, token: 'token-2' });
        const files = [{ modifiedAt: new Date(2026, 11, 1), content: aSettingsFile() }];
        const store = memorySettingsStore({ files, failure: 'upstream', failures: 1 });
        render(<App account={account} store={store} catalog={[aFood()]} />);
        await userEvent.click(screen.getByRole('button', { name: 'Sign in with Google' }));
        const retry = await screen.findByRole('button', { name: 'Sign in and try again' });
        vi.setSystemTime(new Date(2027, 0, 26));

        await userEvent.click(retry);

        // Only a new Sign-in moves the date to sign in by.
        expect(await screen.findByText(/July 26, 2027/)).toBeDefined();
    });

    it('shows the problem of an invalid Food catalog alone, with no screen', () => {
        const problem = new DomainError('invalid', 'Food catalog: digestive-care has no name.');

        render(<App account={AGREES} store={memorySettingsStore()} catalog={problem} />);

        expect(screen.getByRole('alert').textContent).toBe('Food catalog: digestive-care has no name.');
        expect(screen.queryByRole('main')).toBeNull();
    });
});
