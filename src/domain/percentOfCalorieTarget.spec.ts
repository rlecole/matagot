import { describe, expect, it } from 'vitest';
import { percentOfCalorieTarget } from './percentOfCalorieTarget';

describe('percentOfCalorieTarget', () => {
    it.each([
        { kcal: 222, calorieTarget: 222, percent: 100 },
        { kcal: 222, calorieTarget: 205, percent: 108 },
        { kcal: 218, calorieTarget: 222, percent: 98 },
    ])(
        'gives $kcal kcal as $percent% of a Calorie target of $calorieTarget',
        ({ kcal, calorieTarget, percent }) => {
            expect(percentOfCalorieTarget(kcal, calorieTarget)).toBe(percent);
        },
    );

    it('gives a whole percent, a half up', () => {
        // 12.5% and 37.5%
        expect(percentOfCalorieTarget(1, 8)).toBe(13);
        expect(percentOfCalorieTarget(3, 8)).toBe(38);
    });
});
