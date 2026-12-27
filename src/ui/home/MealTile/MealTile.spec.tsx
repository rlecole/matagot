import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { aFood } from '@/domain/mocks/aFood';
import { MealTile } from './MealTile';

const PELLETS = aFood({ id: 'pellets', name: 'Some Pellets' });
const WET_FOOD = aFood({ id: 'wet-food', name: 'Some Wet Food', kind: 'wet' });

describe('MealTile', () => {
    it('lists each amount, labelled Pellets or Wet food, with the product name', () => {
        const served = { pellets: [{ food: PELLETS, grams: 12 }], wetFoods: [{ food: WET_FOOD, quarterCans: 6 }] };

        render(<MealTile meal="evening" served={served} />);

        const amounts = within(screen.getByRole('region', { name: 'Evening' })).getAllByRole('listitem');
        expect(amounts.map(({ textContent }) => textContent)).toEqual([
            '12 g Pellets Some Pellets',
            'one and a half cans Wet food Some Wet Food',
        ]);
    });

    it('says Nothing when the Meal has no food', () => {
        render(<MealTile meal="morning" served={{ pellets: [], wetFoods: [] }} />);

        const tile = screen.getByRole('region', { name: 'Morning' });
        expect(within(tile).queryByRole('listitem')).toBeNull();
        expect(within(tile).getByText('Nothing')).toBeDefined();
    });
});
