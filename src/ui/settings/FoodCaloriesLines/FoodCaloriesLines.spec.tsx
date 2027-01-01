import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { FoodCaloriesShown } from '@/domain/calories/foodCalories';
import { FoodCaloriesLines } from './FoodCaloriesLines';

const renderLines = (foodsCalories: readonly FoodCaloriesShown[]) =>
    render(<FoodCaloriesLines foodId="pellets-1" foodsCalories={foodsCalories} guideCalories={[]} />);

describe('FoodCaloriesLines', () => {
    it('draws 0 kcal a day for a food whose figure is 0', () => {
        renderLines([{ foodId: 'pellets-1', kcal: 0 }]);

        expect(screen.getByText('0 kcal a day')).toBeDefined();
    });

    it("adds the food's percent of the Calorie target to its calories when it has one", () => {
        renderLines([{ foodId: 'pellets-1', kcal: 172, percentOfTarget: 84 }]);

        expect(screen.getByText('172 kcal a day · 84% of target')).toBeDefined();
    });

    it('draws the calories alone for a food with no percent of target', () => {
        renderLines([{ foodId: 'pellets-1', kcal: 172 }]);

        expect(screen.getByText('172 kcal a day')).toBeDefined();
    });
});
