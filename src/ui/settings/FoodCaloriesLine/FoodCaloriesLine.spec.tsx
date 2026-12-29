import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { FoodCaloriesLine } from './FoodCaloriesLine';

describe('FoodCaloriesLine', () => {
    it('draws 0 kcal a day for a food whose figure is 0', () => {
        render(<FoodCaloriesLine foodId="pellets-1" foodsCalories={[{ foodId: 'pellets-1', kcal: 0 }]} />);

        expect(screen.getByText('0 kcal a day')).toBeDefined();
    });

    it('draws nothing for a food with no figure', () => {
        render(<FoodCaloriesLine foodId="gone" foodsCalories={[{ foodId: 'pellets-1', kcal: 172 }]} />);

        expect(screen.queryByText(/kcal/)).toBeNull();
    });
});
