import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { aFood } from '@/domain/mocks/aFood';
import type { SettingsScreenValues } from '../useSettingsScreen/useSettingsScreen';
import { PelletsGroup } from './PelletsGroup';

// The hook's spec owns which Shares show and which foods are offered; this spec checks that the group draws them.

const ONE = [{ foodId: 'pellets-1', name: 'Pellets 1', share: 100, shown: 'none' }] as const;
const THREE = [
    { foodId: 'pellets-1', name: 'Pellets 1', share: 50, shown: 'stepper' },
    { foodId: 'pellets-2', name: 'Pellets 2', share: 30, shown: 'stepper' },
    { foodId: 'pellets-3', name: 'Pellets 3', share: 20, shown: 'rest' },
] as const;

const handlers = () => ({
    onAddPellets: vi.fn(),
    onRemovePellets: vi.fn(),
    onStepShare: vi.fn(),
    onSetMorningShare: vi.fn(),
});

const renderGroup = (
    pellets: SettingsScreenValues['pellets'],
    on = handlers(),
    pelletsToAdd = [aFood({ id: 'other', name: 'Other Pellets' })],
) =>
    render(
        <PelletsGroup
            pellets={pellets}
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

    it('gives each pellet food but the last a Share stepper, the last showing the rest', async () => {
        const on = handlers();
        renderGroup(THREE, on);

        await userEvent.click(screen.getByRole('button', { name: 'Raise the Share of Pellets 1' }));
        await userEvent.click(screen.getByRole('button', { name: 'Lower the Share of Pellets 2' }));

        expect(screen.getByRole('group', { name: 'Share of Pellets 2' }).textContent).toContain('30%');
        expect(screen.queryByRole('group', { name: 'Share of Pellets 3' })).toBeNull();
        expect(within(screen.getByRole('group', { name: 'Pellets 3' })).getByText('20%')).toBeDefined();
        expect(on.onStepShare.mock.calls).toEqual([
            ['pellets-1', 'up'],
            ['pellets-2', 'down'],
        ]);
    });

    it('shows no Share for the only pellet food', () => {
        renderGroup(ONE);

        expect(screen.queryByRole('group', { name: /^Share of / })).toBeNull();
        expect(within(screen.getByRole('group', { name: 'Pellets 1' })).queryByText('100%')).toBeNull();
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
