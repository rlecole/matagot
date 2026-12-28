import { describe, expect, it } from 'vitest';
import { caloriesOf, caloriesOfCans } from './foodCalories';
import { aFood } from './mocks/aFood';

describe('caloriesOf', () => {
    it("gives a food's daily grams times its Calorie figure per kg, unrounded", () => {
        expect(caloriesOf(30, aFood({ calorieFigure: 3659 }))).toBeCloseTo(109.77);
        expect(caloriesOf(20, aFood({ calorieFigure: 3302 }))).toBeCloseTo(66.04);
    });
});

describe('caloriesOfCans', () => {
    it("counts a Wet food's grams as its quarter-Cans times its Can size over four", () => {
        // 3 x 25 g x 0.8 kcal/g
        expect(caloriesOfCans(3, aFood({ kind: 'wet', calorieFigure: 800, canGrams: 100 }))).toBe(60);
    });
});
