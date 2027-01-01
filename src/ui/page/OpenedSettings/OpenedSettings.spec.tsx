import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { aCat } from '@/domain/mocks/aCat';
import { aFood } from '@/domain/mocks/aFood';
import { aSettingsFile } from '@/domain/mocks/aSettingsFile';
import { memorySettingsStore } from '@/use-cases/settings/mocks/memorySettingsStore';
import type { SettingsStore } from '@/use-cases/settings/settingsStore';
import type { SavedSettings } from '@/domain/settingsFile/settingsFile';
import { OpenedSettings } from './OpenedSettings';

const CATALOG = [aFood()];
const CATS = aSettingsFile({ cats: [aCat({ id: 'cat-a', name: 'Cat A' }), aCat({ id: 'cat-b', name: 'Cat B' })] });

// Stands in for the two screens: it lists the Cats of the Settings it is given.
const screens = ({ settingsFile }: SavedSettings) => (
    <main aria-label="Home">
        {settingsFile.cats.map(({ id, name }) => (
            <article key={id} aria-label={name} />
        ))}
    </main>
);

const renderOpened = (store: SettingsStore) =>
    render(<OpenedSettings store={store} catalog={CATALOG} signInAgain={() => Promise.resolve()} screens={screens} />);

const catsShown = () => screen.queryAllByRole('article').map((card) => card.getAttribute('aria-label'));

describe('OpenedSettings', () => {
    it('draws the screens with the Settings read from the store', async () => {
        renderOpened(memorySettingsStore({ files: [{ modifiedAt: new Date('2026-12-01'), content: CATS }] }));

        expect(await screen.findByRole('main', { name: 'Home' })).toBeDefined();
        expect(catsShown()).toEqual(['Cat A', 'Cat B']);
        expect(screen.queryByRole('alert')).toBeNull();
    });

    it('shows that the Settings file is opening, and no screen, until the store answers', async () => {
        renderOpened(memorySettingsStore({ files: [{ modifiedAt: new Date('2026-12-01'), content: CATS }] }));
        expect(screen.getByRole('status')).toBeDefined();
        expect(screen.queryByRole('main')).toBeNull();

        expect(await screen.findByRole('main', { name: 'Home' })).toBeDefined();
        expect(screen.queryByRole('status')).toBeNull();
    });

    it('says there is no Settings file, and draws the screens once the Owner starts empty', async () => {
        renderOpened(memorySettingsStore());
        expect(await screen.findByRole('alert', { name: 'No Settings file' })).toBeDefined();
        expect(screen.queryByRole('main', { name: 'Home' })).toBeNull();

        await userEvent.click(screen.getByRole('button', { name: 'Start empty' }));

        expect(screen.getByRole('main', { name: 'Home' })).toBeDefined();
        expect(screen.queryByRole('alert')).toBeNull();
    });

    it('says when several Settings files exist, with the date of the one used, above the screens', async () => {
        renderOpened(
            memorySettingsStore({
                files: [
                    { modifiedAt: new Date(2026, 11, 20), content: CATS },
                    { modifiedAt: new Date(2026, 11, 1), content: aSettingsFile() },
                ],
            }),
        );

        expect(await screen.findByRole('main', { name: 'Home' })).toBeDefined();
        expect(screen.getByRole('alert', { name: 'Several Settings files' }).textContent).toContain(
            'December 20, 2026',
        );
    });

    it('reports a Settings file that cannot be read, with no screen and no button', async () => {
        renderOpened(memorySettingsStore({ files: [{ modifiedAt: new Date('2026-12-01'), content: 'unreadable' }] }));

        expect(await screen.findByRole('alert', { name: 'Settings file unreadable' })).toBeDefined();
        expect(screen.queryByRole('main', { name: 'Home' })).toBeNull();
        expect(screen.queryByRole('button')).toBeNull();
    });

    it("gives the store's problem, and draws the screens once the Owner signs in again", async () => {
        renderOpened(
            memorySettingsStore({
                files: [{ modifiedAt: new Date('2026-12-01'), content: CATS }],
                failure: 'upstream',
                failures: 1,
            }),
        );
        const problem = await screen.findByRole('alert', { name: 'Settings file not opened' });
        expect(problem.textContent).toContain('The store fails as upstream');

        await userEvent.click(screen.getByRole('button', { name: 'Sign in and try again' }));

        expect(await screen.findByRole('main', { name: 'Home' })).toBeDefined();
    });
});
