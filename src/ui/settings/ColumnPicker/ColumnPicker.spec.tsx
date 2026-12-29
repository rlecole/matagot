import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { GuideColumnsShown } from '@/domain/guideColumns';
import { ColumnPicker } from './ColumnPicker';

const renderPicker = (guideColumns: GuideColumnsShown, column?: string, onChooseColumn = vi.fn()) =>
    render(
        <ColumnPicker foodId="a-food" column={column} guideColumns={guideColumns} onChooseColumn={onChooseColumn} />,
    );

const picker = () => screen.getByRole('combobox', { name: 'Guide column' });

const optionsShown = () =>
    within(picker())
        .getAllByRole('option')
        .map(({ textContent }) => textContent);

describe('ColumnPicker', () => {
    it('offers the Activity levels of a guide by activity as low, normal and high activity', () => {
        renderPicker({ isByActivity: true, offered: ['low', 'normal', 'high'] }, 'normal');

        expect(optionsShown()).toEqual(['low activity', 'normal activity', 'high activity']);
        expect(picker()).toHaveProperty('value', 'normal');
    });

    it('offers the columns a guide names by their own names, and reports the one picked for its food', async () => {
        const onChooseColumn = vi.fn();
        renderPicker({ isByActivity: false, offered: ['Weight Loss', 'Maintenance'] }, 'Weight Loss', onChooseColumn);

        await userEvent.selectOptions(picker(), 'Maintenance');

        expect(optionsShown()).toEqual(['Weight Loss', 'Maintenance']);
        expect(onChooseColumn.mock.calls).toEqual([['a-food', 'Maintenance']]);
    });

    it('shows no picker for a guide of a single column, nor for a food with none', () => {
        renderPicker({ isByActivity: true, offered: ['low'] }, 'low');
        renderPicker({ isByActivity: false, offered: [] });

        expect(screen.queryByRole('combobox')).toBeNull();
    });
});
