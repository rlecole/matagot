import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { aCat } from '@/domain/mocks/aCat';
import { aFood } from '@/domain/mocks/aFood';
import { aWetFood } from '@/domain/mocks/aWetFood';
import { aSettingsFile } from '@/domain/mocks/aSettingsFile';
import { memorySettingsStore } from '@/use-cases/settings/mocks/memorySettingsStore';
import { theRevisionSaved } from '@/use-cases/settings/mocks/theRevisionSaved';
import type { SettingsStore } from '@/use-cases/settings/settingsStore';
import { Screens } from './Screens';

const CATS = [
    aCat({
        id: 'cat-a',
        name: 'Cat A',
        morningShare: 80,
        wetFoods: [aWetFood({ foodId: 'wet-food', dailyQuarterCans: 1 })],
    }),
    aCat({ id: 'cat-b', name: 'Cat B', wetFoods: [aWetFood({ foodId: 'wet-food', dailyQuarterCans: 3 })] }),
];

// Stand-ins for the two screens: home lists the Morning shares and daily Cans, opens a Cat, steps its Cans and
// adds a Cat; settings shows what the Cat eats, raises its Morning share, steps its Cans and removes the Cat.
const renderScreens = (
    store: SettingsStore = memorySettingsStore(),
    revision?: string,
    signInAgain = () => Promise.resolve(),
) =>
    render(
        <Screens
            store={store}
            opened={{ settingsFile: aSettingsFile({ cats: CATS }), revision }}
            signInAgain={signInAgain}
            catalog={[aFood()]}
            home={({ cats, onEdit, onStepCans, onAddCat }) => (
                <main aria-label="Home">
                    {cats.map((cat) => (
                        <button key={cat.id} type="button" onClick={() => onEdit(cat.id)}>
                            Edit {cat.name} at {cat.morningShare}%
                        </button>
                    ))}
                    {cats.flatMap((cat) =>
                        cat.wetFoods.map((wetFood) => (
                            <button
                                key={`${cat.id}-${wetFood.foodId}`}
                                type="button"
                                onClick={() => onStepCans(cat.id, { foodId: wetFood.foodId, direction: 'up' })}
                            >
                                {cat.name} eats {wetFood.dailyQuarterCans} quarter-Cans a day
                            </button>
                        )),
                    )}
                    <button type="button" onClick={onAddCat}>
                        + Add a cat
                    </button>
                </main>
            )}
            settings={({ cat, onChange, onStepCans, onBack, onRemove }) => (
                <main aria-label={`Settings of ${cat.name}`}>
                    <p>
                        {cat.morningShare}% in the morning, {cat.pellets.length + cat.wetFoods.length} foods
                    </p>
                    {cat.wetFoods.map((wetFood) => (
                        <button
                            key={wetFood.foodId}
                            type="button"
                            onClick={() => onStepCans({ foodId: wetFood.foodId, direction: 'up' })}
                        >
                            {wetFood.dailyQuarterCans} quarter-Cans a day
                        </button>
                    ))}
                    <button type="button" onClick={() => onChange({ ...cat, morningShare: cat.morningShare + 1 })}>
                        Raise
                    </button>
                    <button type="button" onClick={onBack}>
                        Back
                    </button>
                    <button type="button" onClick={onRemove}>
                        Remove
                    </button>
                </main>
            )}
        />,
    );

const bar = () => screen.queryByRole('region', { name: 'Unsaved changes' });

const catsListed = () => screen.getAllByRole('button', { name: /^Edit/ }).map(({ textContent }) => textContent);

const raiseCatA = async () => {
    await userEvent.click(screen.getByRole('button', { name: /Edit Cat A/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Raise' }));
};

const stepCatA = () => userEvent.click(screen.getByRole('button', { name: 'Cat A eats 1 quarter-Cans a day' }));

describe('Screens', () => {
    it("redraws the home screen with a Cat's Cans stepped", async () => {
        renderScreens();

        await stepCatA();

        expect(screen.getByRole('button', { name: 'Cat A eats 2 quarter-Cans a day' })).toBeDefined();
    });

    it('opens the settings of the Cat chosen on the home screen', async () => {
        renderScreens();

        await userEvent.click(screen.getByRole('button', { name: /Edit Cat B/ }));

        expect(screen.getByRole('main', { name: 'Settings of Cat B' })).toBeDefined();
        expect(screen.queryByRole('main', { name: 'Home' })).toBeNull();
    });

    it('opens the settings on the Cans stepped on the home screen', async () => {
        renderScreens();
        await stepCatA();

        await userEvent.click(screen.getByRole('button', { name: /Edit Cat A/ }));

        expect(screen.getByRole('main', { name: 'Settings of Cat A' }).textContent).toContain('2 quarter-Cans a day');
    });

    it("steps the open Cat's Cans from the settings screen", async () => {
        renderScreens();
        await userEvent.click(screen.getByRole('button', { name: /Edit Cat B/ }));

        await userEvent.click(screen.getByRole('button', { name: '3 quarter-Cans a day' }));

        expect(screen.getByRole('button', { name: '4 quarter-Cans a day' })).toBeDefined();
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

    it("draws an added Cat's settings, and the home screen without a Cat removed from its settings", async () => {
        renderScreens();

        await userEvent.click(screen.getByRole('button', { name: '+ Add a cat' }));
        expect(screen.getByRole('main', { name: 'Settings of New cat' })).toBeDefined();
        await userEvent.click(screen.getByRole('button', { name: 'Remove' }));

        expect(catsListed()).toEqual(['Edit Cat A at 80%', 'Edit Cat B at 50%']);
    });

    it('keeps the new value and hides the bar once Save is done, its buttons disabled until then', async () => {
        let finishSave = () => {};
        const saveFinished = new Promise<void>((resolve) => {
            finishSave = resolve;
        });
        renderScreens(memorySettingsStore({ savesWaitFor: saveFinished }));
        await raiseCatA();

        await userEvent.click(screen.getByRole('button', { name: 'Save' }));
        const buttons = within(screen.getByRole('region', { name: 'Unsaved changes' })).getAllByRole('button');
        expect(buttons.map((button) => button.matches(':disabled'))).toEqual([true, true]);
        finishSave();

        await waitFor(() => expect(bar()).toBeNull());
        await userEvent.click(screen.getByRole('button', { name: 'Back' }));
        expect(screen.getByRole('button', { name: 'Edit Cat A at 81%' })).toBeDefined();
    });

    it("keeps the bar with the Save's problem, and hides it once the Owner signs in again and it saves", async () => {
        renderScreens(memorySettingsStore({ failure: 'unauthenticated', failingCall: 'save', failures: 1 }));
        await raiseCatA();

        await userEvent.click(screen.getByRole('button', { name: 'Save' }));
        const problem = await screen.findByRole('alert', { name: 'Save failed' });
        expect(problem.textContent).toContain('The store fails as unauthenticated');

        await userEvent.click(screen.getByRole('button', { name: 'Sign in and try again' }));

        await waitFor(() => expect(bar()).toBeNull());
    });

    it('offers no second Sign-in, and disables the bar, while it signs in again to save', async () => {
        let finishSignIn = () => {};
        const signingIn = new Promise<void>((resolve) => {
            finishSignIn = resolve;
        });
        const store = memorySettingsStore({ failure: 'unauthenticated', failingCall: 'save', failures: 1 });
        renderScreens(store, undefined, () => signingIn);
        await raiseCatA();
        await userEvent.click(screen.getByRole('button', { name: 'Save' }));

        await userEvent.click(await screen.findByRole('button', { name: 'Sign in and try again' }));

        expect(screen.queryByRole('button', { name: 'Sign in and try again' })).toBeNull();
        const buttons = within(screen.getByRole('region', { name: 'Unsaved changes' })).getAllByRole('button');
        expect(buttons.map((button) => button.matches(':disabled'))).toEqual([true, true]);
        finishSignIn();
        await waitFor(() => expect(bar()).toBeNull());
    });

    it('says on either screen to redo a change refused as changed elsewhere, with no try-out left', async () => {
        const store = memorySettingsStore();
        const opened = await theRevisionSaved(store, aSettingsFile({ cats: CATS }));
        await store.save(aSettingsFile({ cats: [aCat({ id: 'cat-a', name: 'Cat A', morningShare: 90 })] }), opened);
        renderScreens(store, opened);
        await raiseCatA();

        await userEvent.click(screen.getByRole('button', { name: 'Save' }));

        expect(await screen.findByRole('alert', { name: 'Settings changed elsewhere' })).toBeDefined();
        expect(bar()).toBeNull();
        await userEvent.click(screen.getByRole('button', { name: 'Back' }));
        expect(screen.getByRole('alert', { name: 'Settings changed elsewhere' })).toBeDefined();
    });

    it.each([
        { shown: 'home', changeSomething: stepCatA },
        { shown: 'settings', changeSomething: raiseCatA },
    ])(
        'shows no $shown screen, only that the file cannot be read and why, when a refused Save finds it so',
        async ({ changeSomething }) => {
            const store = memorySettingsStore();
            const opened = await theRevisionSaved(store, aSettingsFile({ cats: CATS }));
            store.addFile({ modifiedAt: new Date('2026-12-20'), content: 'unreadable' });
            renderScreens(store, opened);
            await changeSomething();

            await userEvent.click(screen.getByRole('button', { name: 'Save' }));

            expect(await screen.findByRole('alert', { name: 'Settings file unreadable' })).toBeDefined();
            expect(screen.getByText('Settings file: the file is not JSON.')).toBeDefined();
            expect(screen.queryByRole('main')).toBeNull();
            expect(screen.queryByRole('button')).toBeNull();
        },
    );
});
