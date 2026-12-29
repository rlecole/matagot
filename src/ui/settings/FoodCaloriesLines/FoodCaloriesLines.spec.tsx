import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { FoodCaloriesLines } from './FoodCaloriesLines';

describe('FoodCaloriesLines', () => {
    it('draws 0 kcal a day for a food whose figure is 0', () => {
        render(
            <FoodCaloriesLines
                foodId="pellets-1"
                foodsCalories={[{ foodId: 'pellets-1', kcal: 0 }]}
                guideCalories={[]}
            />,
        );

        expect(screen.getByText('0 kcal a day')).toBeDefined();
    });
});
