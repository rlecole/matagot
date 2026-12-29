import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { ColumnChoice } from '@/domain/guideColumns';
import { ColumnPicker } from './ColumnPicker';

// Which columns are offered, and by which label, is owned by columnChoicesOf; this spec checks that the picker draws
// them.

const renderPicker = (choices: readonly ColumnChoice[], column?: string, onChooseColumn = vi.fn()) =>
    render(<ColumnPicker foodId="a-food" column={column} choices={choices} onChooseColumn={onChooseColumn} />);

const picker = () => screen.getByRole('combobox', { name: 'Guide column' });

describe('ColumnPicker', () => {
    it('offers each choice by its label, the column held selected, and reports the one picked', async () => {
        const onChooseColumn = vi.fn();
        renderPicker(
            [
                { column: 'low', label: 'low activity' },
                { column: 'normal', label: 'normal activity' },
            ],
            'low',
            onChooseColumn,
        );

        expect(picker()).toHaveProperty('value', 'low');
        await userEvent.selectOptions(picker(), 'normal activity');

        expect(
            within(picker())
                .getAllByRole('option')
                .map(({ textContent }) => textContent),
        ).toEqual(['low activity', 'normal activity']);
        expect(onChooseColumn.mock.calls).toEqual([['a-food', 'normal']]);
    });

    it('shows no picker when there is no choice to make', () => {
        renderPicker([]);

        expect(screen.queryByRole('combobox')).toBeNull();
    });
});
