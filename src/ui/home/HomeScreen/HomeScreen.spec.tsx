import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { Cat } from '@/domain/cat';
import { aCat } from '@/domain/mocks/aCat';
import { aFood } from '@/domain/mocks/aFood';
import { newCat } from '@/domain/newCat';
import { HomeScreen } from './HomeScreen';

// One quarter-Can of the Wet food makes 25% of its Program at 11 lb, low activity.
const CATALOG = [
    aFood({ id: 'pellets', name: 'Some Pellets' }),
    aFood({
        id: 'wet-food',
        name: 'Some Wet Food',
        kind: 'wet',
        canGrams: 85,
        guide: { columns: 'activity', rows: [{ lb: 11, grams: { low: 85 } }] },
    }),
];
const PELLETS = [{ foodId: 'pellets', dailyGrams: 50 }];

const ONE_QUARTER = [{ foodId: 'wet-food', morningQuarterCans: 0, eveningQuarterCans: 1 }];

const renderHome = (cats: readonly Cat[], { onEdit = vi.fn(), onStepCans = vi.fn(), onAddCat = vi.fn() } = {}) =>
    render(
        <HomeScreen
            today={new Date(2026, 0, 5)}
            signInBy={new Date(2026, 6, 5)}
            cats={cats}
            catalog={CATALOG}
            onEdit={onEdit}
            onStepCans={onStepCans}
            onAddCat={onAddCat}
        />,
    );

describe('HomeScreen', () => {
    it("draws one card per Cat, and a Cat whose food no longer fits leaves the others' Rations drawn", () => {
        renderHome([
            aCat({ id: 'fits', name: 'Fits', pellets: PELLETS }),
            aCat({ id: 'no-longer-fits', name: 'No longer fits', referenceWeightLb: 13, pellets: PELLETS }),
        ]);

        const fits = screen.getByRole('article', { name: 'Fits' });
        const noLongerFits = screen.getByRole('article', { name: 'No longer fits' });
        expect(within(fits).getAllByRole('region')).toHaveLength(2);
        expect(within(fits).queryByRole('alert')).toBeNull();
        expect(within(noLongerFits).getByRole('alert').textContent).toMatch(/Some Pellets/);
        expect(within(noLongerFits).queryByRole('region')).toBeNull();
    });

    it('gives the circles of two cards different colours', () => {
        renderHome([aCat({ id: 'first', name: 'First' }), aCat({ id: 'second', name: 'Second' })]);

        const [first, second] = screen.getAllByTestId('initial').map(({ style }) => style.background);
        expect(first).toBeTruthy();
        expect(second).toBeTruthy();
        expect(first).not.toBe(second);
    });

    it('tells which Cat to edit and whose Cans to step', async () => {
        const onEdit = vi.fn();
        const onStepCans = vi.fn();
        renderHome(
            [aCat({ id: 'cat-a', name: 'Cat A' }), aCat({ id: 'cat-b', name: 'Cat B', wetFoods: ONE_QUARTER })],
            {
                onEdit,
                onStepCans,
            },
        );
        const catB = screen.getByRole('article', { name: 'Cat B' });

        await userEvent.click(within(catB).getByRole('button', { name: 'Edit' }));
        await userEvent.click(within(catB).getByRole('button', { name: 'More in the morning' }));

        expect(onEdit.mock.calls).toEqual([['cat-b']]);
        expect(onStepCans.mock.calls).toEqual([['cat-b', { foodId: 'wet-food', meal: 'morning', direction: 'up' }]]);
    });

    it('reports a tap on + Add a cat', async () => {
        const onAddCat = vi.fn();
        renderHome([aCat({ id: 'cat-a', name: 'Cat A' })], { onAddCat });

        await userEvent.click(screen.getByRole('button', { name: '+ Add a cat' }));

        expect(onAddCat).toHaveBeenCalledOnce();
    });

    it("says a newly made Cat has no food chosen yet on that Cat's card", () => {
        renderHome([newCat({ id: 'cat-new', name: 'New cat' }, CATALOG)]);

        expect(within(screen.getByRole('article', { name: 'New cat' })).getByRole('status').textContent).toBe(
            'No food chosen yet.',
        );
    });
});
