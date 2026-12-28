import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { aFood } from '@/domain/mocks/aFood';
import type { PelletsShown } from '@/domain/pellets';
import { PelletsGroup } from './PelletsGroup';

// The hook's spec owns which foods are offered; this spec checks that the group draws them.

const ONE = [{ foodId: 'pellets-1', name: 'Pellets 1', dailyGrams: 30 }];
const THREE = [
    { foodId: 'pellets-1', name: 'Pellets 1', dailyGrams: 26 },
    { foodId: 'pellets-2', name: 'Pellets 2', dailyGrams: 24 },
    { foodId: 'pellets-3', name: 'Pellets 3', dailyGrams: 0 },
];

const handlers = () => ({
    onAddPellets: vi.fn(),
    onRemovePellets: vi.fn(),
    onSetDailyGrams: vi.fn(),
    onSetMorningShare: vi.fn(),
});

const renderGroup = (
    pellets: readonly PelletsShown[],
    on = handlers(),
    pelletsToAdd = [aFood({ id: 'other', name: 'Other Pellets' })],
) =>
    render(
        <PelletsGroup
            pellets={pellets}
            guideCalories={[]}
            pelletsToAdd={pelletsToAdd}
            morningShare={100}
            morningShareEnds={{ morning: 'all', evening: 'none' }}
            {...on}
        />,
    );

describe('PelletsGroup', () => {
    it('lists each pellet food with a remove button', async () => {
        const on = handlers();
        renderGroup(THREE, on);

        await userEvent.click(screen.getByRole('button', { name: 'Remove Pellets 2' }));

        expect(screen.getAllByRole('button', { name: /^Remove / })).toHaveLength(3);
        expect(on.onRemovePellets.mock.calls).toEqual([['pellets-2']]);
    });

    it('gives each pellet food its daily grams, and reports what is typed for it', async () => {
        const on = handlers();
        renderGroup(THREE, on);

        await userEvent.type(screen.getByRole('textbox', { name: 'Daily grams of Pellets 1' }), '5');

        expect(screen.getByRole('textbox', { name: 'Daily grams of Pellets 2' })).toHaveProperty('value', '24');
        expect(on.onSetDailyGrams.mock.calls).toEqual([['pellets-1', '265']]);
    });

    it('offers to add the pellet foods it is given and reports the one picked', async () => {
        const on = handlers();
        renderGroup(ONE, on, [aFood({ id: 'other', name: 'Other Pellets' }), aFood({ id: 'more', name: 'More' })]);

        const add = screen.getByRole('combobox', { name: 'Add pellets' });
        await userEvent.selectOptions(add, 'More');

        expect(
            within(add)
                .getAllByRole('option')
                .map(({ textContent }) => textContent),
        ).toEqual(['+ Add pellets', 'Other Pellets', 'More']);
        expect(on.onAddPellets.mock.calls).toEqual([['more']]);
    });

    it('sets the Morning share with a slider in steps of 5%, both ends labelled', () => {
        renderGroup(ONE);

        const slider = screen.getByRole('slider', { name: 'Morning share', description: /all.*none/ });
        expect(slider).toMatchObject({ min: '0', max: '100', step: '5', value: '100' });
    });

    it('replaces the slider with a wet-food-only line when the Cat has no Pellets', () => {
        renderGroup([]);

        expect(screen.queryByRole('slider')).toBeNull();
        expect(screen.getByText(/wet food only/)).toBeDefined();
        expect(screen.getByRole('combobox', { name: 'Add pellets' })).toBeDefined();
    });
});
