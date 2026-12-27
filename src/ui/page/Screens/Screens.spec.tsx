import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { aCat } from '@/domain/mocks/aCat';
import { Screens } from './Screens';

const CATS = [aCat({ id: 'cat-a', name: 'Cat A', portionSize: 80 }), aCat({ id: 'cat-b', name: 'Cat B' })];

// Stand-ins for the two screens: home lists the Portion sizes and opens a Cat, settings raises its Portion size.
const renderScreens = () =>
    render(
        <Screens
            savedCats={CATS}
            home={({ cats, openSettings }) => (
                <main aria-label="Home">
                    {cats.map((cat) => (
                        <button key={cat.id} type="button" onClick={() => openSettings(cat.id)}>
                            Edit {cat.name} at {cat.portionSize}%
                        </button>
                    ))}
                </main>
            )}
            settings={({ cat, change, back }) => (
                <main aria-label={`Settings of ${cat.name}`}>
                    <button type="button" onClick={() => change({ ...cat, portionSize: cat.portionSize + 1 })}>
                        Raise
                    </button>
                    <button type="button" onClick={back}>
                        Back
                    </button>
                </main>
            )}
        />,
    );

const save = () => screen.queryByRole('button', { name: 'Save' });

describe('Screens', () => {
    it('opens the settings of the Cat chosen on the home screen', async () => {
        renderScreens();

        await userEvent.click(screen.getByRole('button', { name: /Edit Cat B/ }));

        expect(screen.getByRole('main', { name: 'Settings of Cat B' })).toBeDefined();
        expect(screen.queryByRole('main', { name: 'Home' })).toBeNull();
    });

    it('comes back home with the try-out kept', async () => {
        renderScreens();

        await userEvent.click(screen.getByRole('button', { name: /Edit Cat A/ }));
        await userEvent.click(screen.getByRole('button', { name: 'Raise' }));
        await userEvent.click(screen.getByRole('button', { name: 'Back' }));

        expect(screen.getByRole('button', { name: 'Edit Cat A at 81%' })).toBeDefined();
        expect(save()).not.toBeNull();
    });

    it('shows the unsaved bar on the settings screen only once something changed', async () => {
        renderScreens();
        await userEvent.click(screen.getByRole('button', { name: /Edit Cat A/ }));
        expect(save()).toBeNull();

        await userEvent.click(screen.getByRole('button', { name: 'Raise' }));

        expect(save()).not.toBeNull();
    });

    it('drops the try-out on cancel, staying on the settings screen', async () => {
        renderScreens();
        await userEvent.click(screen.getByRole('button', { name: /Edit Cat A/ }));
        await userEvent.click(screen.getByRole('button', { name: 'Raise' }));

        await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
        await userEvent.click(screen.getByRole('button', { name: 'Back' }));

        expect(screen.getByRole('button', { name: 'Edit Cat A at 80%' })).toBeDefined();
        expect(save()).toBeNull();
    });

    it('keeps the try-out on save, and the bar goes', async () => {
        renderScreens();
        await userEvent.click(screen.getByRole('button', { name: /Edit Cat A/ }));
        await userEvent.click(screen.getByRole('button', { name: 'Raise' }));

        await userEvent.click(screen.getByRole('button', { name: 'Save' }));
        await userEvent.click(screen.getByRole('button', { name: 'Back' }));

        expect(screen.getByRole('button', { name: 'Edit Cat A at 81%' })).toBeDefined();
        expect(save()).toBeNull();
    });
});
