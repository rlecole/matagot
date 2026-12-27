import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { aCat } from '@/domain/mocks/aCat';
import { aFood } from '@/domain/mocks/aFood';
import { aSettingsFile } from '@/domain/mocks/aSettingsFile';
import { memorySettingsStore } from '@/use-cases/settings/mocks/memorySettingsStore';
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

// Stand-ins for the two screens: home lists the Portion sizes and evening Cans, opens a Cat, steps its Cans and
// adds a Cat; settings shows what the Cat eats, raises its Portion size and removes the Cat.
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
            home={({ cats, openSettings, stepCans, addCat }) => (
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
                                onClick={() =>
                                    stepCans(cat.id, { foodId: wetFood.foodId, meal: 'evening', direction: 'up' })
                                }
                            >
                                {cat.name} eats {wetFood.eveningQuarterCans} quarter-Cans in the evening
                            </button>
                        )),
                    )}
                    <button type="button" onClick={addCat}>
                        + Add a cat
                    </button>
                </main>
            )}
            settings={({ cat, change, back, remove }) => (
                <main aria-label={`Settings of ${cat.name}`}>
                    <p>
                        {cat.portionSize}% portion, {cat.morningShare}% in the morning,{' '}
                        {cat.pellets.length + cat.wetFoods.length} foods, reference weight {cat.referenceWeightLb} lb
                    </p>
                    {cat.wetFoods.map((wetFood) => (
                        <p key={wetFood.foodId}>{wetFood.eveningQuarterCans} quarter-Cans in the evening</p>
                    ))}
                    <button type="button" onClick={() => change({ ...cat, portionSize: cat.portionSize + 1 })}>
                        Raise
                    </button>
                    <button type="button" onClick={back}>
                        Back
                    </button>
                    <button type="button" onClick={remove}>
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

    it('opens a new Cat on + Add a cat: no food, 100% portion, half the Pellets in the morning', async () => {
        renderScreens();

        await userEvent.click(screen.getByRole('button', { name: '+ Add a cat' }));

        expect(screen.getByRole('main', { name: 'Settings of New cat' }).textContent).toContain(
            '100% portion, 50% in the morning, 0 foods, reference weight 11 lb',
        );
        expect(bar()).not.toBeNull();
    });

    it('comes back home with the added Cat after the others, and drops it on Cancel from its settings', async () => {
        renderScreens();
        await userEvent.click(screen.getByRole('button', { name: '+ Add a cat' }));
        await userEvent.click(screen.getByRole('button', { name: 'Back' }));
        expect(catsListed()).toEqual(['Edit Cat A at 80%', 'Edit Cat B at 100%', 'Edit New cat at 100%']);

        await userEvent.click(screen.getByRole('button', { name: /Edit New cat/ }));
        await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));

        expect(catsListed()).toEqual(['Edit Cat A at 80%', 'Edit Cat B at 100%']);
        expect(bar()).toBeNull();
    });

    it('returns home without a removed Cat, and brings it back, still on the home screen, on Cancel', async () => {
        renderScreens();
        await userEvent.click(screen.getByRole('button', { name: /Edit Cat A/ }));

        await userEvent.click(screen.getByRole('button', { name: 'Remove' }));
        expect(catsListed()).toEqual(['Edit Cat B at 100%']);
        expect(bar()).not.toBeNull();

        await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));

        expect(screen.getByRole('main', { name: 'Home' })).toBeDefined();
        expect(catsListed()).toEqual(['Edit Cat A at 80%', 'Edit Cat B at 100%']);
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

    it('says to redo the change when Save is refused as changed elsewhere, with no try-out left', async () => {
        const store = memorySettingsStore();
        const opened = await store.save(aSettingsFile({ cats: CATS }), undefined);
        await store.save(aSettingsFile({ cats: [aCat({ id: 'cat-a', name: 'Cat A', portionSize: 90 })] }), opened);
        renderScreens(store, opened);
        await raiseCatA();

        await userEvent.click(screen.getByRole('button', { name: 'Save' }));

        expect(await screen.findByRole('alert', { name: 'Settings changed elsewhere' })).toBeDefined();
        expect(bar()).toBeNull();
    });

    it('shows only that the Settings file cannot be read when a refused Save finds it so', async () => {
        const store = memorySettingsStore();
        const opened = await store.save(aSettingsFile({ cats: CATS }), undefined);
        store.addFile({ modifiedAt: new Date('2026-12-20'), content: 'unreadable' });
        renderScreens(store, opened);
        await raiseCatA();

        await userEvent.click(screen.getByRole('button', { name: 'Save' }));

        expect(await screen.findByRole('alert', { name: 'Settings file unreadable' })).toBeDefined();
        expect(screen.queryByRole('main')).toBeNull();
        expect(screen.queryByRole('button')).toBeNull();
    });
});
