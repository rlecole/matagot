import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { aCat } from '@/domain/mocks/aCat';
import { aSettingsFile } from '@/domain/mocks/aSettingsFile';
import { memorySettingsStore } from '@/infrastructure/memory/memorySettingsStore';
import type { SettingsStore } from '@/use-cases/settings/settingsStore';
import { Screens } from './Screens';

const CATS = [
    aCat({
        id: 'cat-a',
        name: 'Cat A',
        portionSize: 80,
        wetFoods: [{ foodId: 'wet-food', morningQuarterCans: 0, eveningQuarterCans: 1 }],
    }),
    aCat({ id: 'cat-b', name: 'Cat B' }),
];

// Stand-ins for the two screens: home lists the Portion sizes and evening Cans, opens a Cat and steps its Cans;
// settings shows the evening Cans and raises its Portion size.
const renderScreens = (store: SettingsStore = memorySettingsStore()) =>
    render(
        <Screens
            store={store}
            opened={{ settingsFile: aSettingsFile({ cats: CATS }), revision: undefined }}
            home={({ cats, openSettings, stepCans }) => (
                <main aria-label="Home">
                    {cats.map((cat) => (
                        <button key={cat.id} type="button" onClick={() => openSettings(cat.id)}>
                            Edit {cat.name} at {cat.portionSize}%
                        </button>
                    ))}
                    {cats.flatMap((cat) =>
                        cat.wetFoods.map((wetFood) => (
                            <button
                                key={`${cat.id}-${wetFood.foodId}`}
                                type="button"
                                onClick={() => stepCans(cat.id, wetFood.foodId, 'evening', 'up')}
                            >
                                {cat.name} eats {wetFood.eveningQuarterCans} quarter-Cans in the evening
                            </button>
                        )),
                    )}
                </main>
            )}
            settings={({ cat, change, back }) => (
                <main aria-label={`Settings of ${cat.name}`}>
                    {cat.wetFoods.map((wetFood) => (
                        <p key={wetFood.foodId}>{wetFood.eveningQuarterCans} quarter-Cans in the evening</p>
                    ))}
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

const bar = () => screen.queryByRole('region', { name: 'Unsaved changes' });

const raiseCatA = async () => {
    await userEvent.click(screen.getByRole('button', { name: /Edit Cat A/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Raise' }));
};

describe('Screens', () => {
    it("redraws the home screen with a Cat's Cans stepped", async () => {
        renderScreens();

        await userEvent.click(screen.getByRole('button', { name: 'Cat A eats 1 quarter-Cans in the evening' }));

        expect(screen.getByRole('button', { name: 'Cat A eats 2 quarter-Cans in the evening' })).toBeDefined();
    });

    it('opens the settings of the Cat chosen on the home screen', async () => {
        renderScreens();

        await userEvent.click(screen.getByRole('button', { name: /Edit Cat B/ }));

        expect(screen.getByRole('main', { name: 'Settings of Cat B' })).toBeDefined();
        expect(screen.queryByRole('main', { name: 'Home' })).toBeNull();
    });

    it('opens the settings on the Cans stepped on the home screen', async () => {
        renderScreens();
        await userEvent.click(screen.getByRole('button', { name: 'Cat A eats 1 quarter-Cans in the evening' }));

        await userEvent.click(screen.getByRole('button', { name: /Edit Cat A/ }));

        expect(screen.getByRole('main', { name: 'Settings of Cat A' }).textContent).toContain(
            '2 quarter-Cans in the evening',
        );
    });

    it('comes back home with the Try-out kept and the bar still shown', async () => {
        renderScreens();
        await raiseCatA();

        await userEvent.click(screen.getByRole('button', { name: 'Back' }));

        expect(screen.getByRole('button', { name: 'Edit Cat A at 81%' })).toBeDefined();
        expect(bar()).not.toBeNull();
    });

    it('shows the unsaved bar on the settings screen once something changed', async () => {
        renderScreens();
        await userEvent.click(screen.getByRole('button', { name: /Edit Cat A/ }));
        expect(bar()).toBeNull();

        await userEvent.click(screen.getByRole('button', { name: 'Raise' }));

        expect(bar()).not.toBeNull();
    });

    it('brings back the saved values on Cancel, staying on the settings screen', async () => {
        renderScreens();
        await raiseCatA();

        await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
        expect(screen.getByRole('main', { name: 'Settings of Cat A' })).toBeDefined();
        await userEvent.click(screen.getByRole('button', { name: 'Back' }));

        expect(screen.getByRole('button', { name: 'Edit Cat A at 80%' })).toBeDefined();
        expect(bar()).toBeNull();
    });

    it('keeps the new value and hides the bar once Save is done, its buttons disabled until then', async () => {
        const memory = memorySettingsStore();
        let finishSave = () => {};
        const saveFinished = new Promise<void>((resolve) => {
            finishSave = resolve;
        });
        const slowStore: SettingsStore = {
            load: () => memory.load(),
            save: async (settingsFile, revision) => {
                await saveFinished;
                return memory.save(settingsFile, revision);
            },
        };
        renderScreens(slowStore);
        await raiseCatA();

        await userEvent.click(screen.getByRole('button', { name: 'Save' }));
        const buttons = within(screen.getByRole('region', { name: 'Unsaved changes' })).getAllByRole('button');
        expect(buttons.map((button) => button.matches(':disabled'))).toEqual([true, true]);
        finishSave();

        await waitFor(() => expect(bar()).toBeNull());
        await userEvent.click(screen.getByRole('button', { name: 'Back' }));
        expect(screen.getByRole('button', { name: 'Edit Cat A at 81%' })).toBeDefined();
    });
});
