import { describe, expect, it } from 'vitest';
import { percentOfCalorieTarget } from './percentOfCalorieTarget';

describe('percentOfCalorieTarget', () => {
    it.each([
        { daysCalories: 222, calorieTarget: 222, percent: 100 },
        { daysCalories: 222, calorieTarget: 205, percent: 108 },
        { daysCalories: 218, calorieTarget: 222, percent: 98 },
    ])(
        'gives $daysCalories kcal as $percent% of a Calorie target of $calorieTarget',
        ({ daysCalories, calorieTarget, percent }) => {
            expect(percentOfCalorieTarget(daysCalories, calorieTarget)).toBe(percent);
        },
    );

    it('gives a whole percent, a half up', () => {
        // 12.5% and 37.5%
        expect(percentOfCalorieTarget(1, 8)).toBe(13);
        expect(percentOfCalorieTarget(3, 8)).toBe(38);
    });
});
