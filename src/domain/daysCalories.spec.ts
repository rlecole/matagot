import { describe, expect, it } from 'vitest';
import { daysCalories } from './daysCalories';
import { aFood } from './mocks/aFood';
import { aServedRation } from './mocks/aServedRation';

const pelletsOf = (calorieFigure: number, dailyGrams: number) => ({
    food: aFood({ calorieFigure }),
    dailyGrams,
    morningGrams: 0,
    eveningGrams: dailyGrams,
});

const wetFoodOf = (calorieFigure: number, canGrams: number, morningQuarterCans: number, eveningQuarterCans = 0) => ({
    food: aFood({ kind: 'wet', calorieFigure, canGrams }),
    morningQuarterCans,
    eveningQuarterCans,
});

describe('daysCalories', () => {
    it("adds up each pellet food's daily grams times its Calorie figure per kg", () => {
        const pellets = [pelletsOf(3659, 30), pelletsOf(3302, 20)];

        // 109.77 + 66.04 kcal
        expect(daysCalories(aServedRation({ pellets, wetFoods: [] }))).toBe(176);
    });

    it("counts a Wet food's grams as its quarter-Cans of both Meals times its Can size over four", () => {
        const wetFoods = [wetFoodOf(800, 100, 1, 2)];

        // 3 x 25 g x 0.8 kcal/g
        expect(daysCalories(aServedRation({ pellets: [], wetFoods }))).toBe(60);
    });

    it('adds the Pellets and the Wet food of the day', () => {
        const ration = aServedRation({ pellets: [pelletsOf(3659, 30)], wetFoods: [wetFoodOf(806, 85, 0, 2)] });

        // Cat A: 109.77 + 34.255 kcal
        expect(daysCalories(ration)).toBe(144);
    });

    it.each([
        { calorieFigure: 1050, kcal: 11 },
        { calorieFigure: 1049, kcal: 10 },
        { calorieFigure: 1020, kcal: 10 },
    ])('gives whole kcal, a half up: 10 g at $calorieFigure kcal/kg is $kcal', ({ calorieFigure, kcal }) => {
        expect(daysCalories(aServedRation({ pellets: [pelletsOf(calorieFigure, 10)], wetFoods: [] }))).toBe(kcal);
    });

    it('rounds the total once, not each food', () => {
        const pellets = [pelletsOf(1040, 10), pelletsOf(1040, 10)];

        // 10.4 + 10.4 kcal: 21 on the total, 20 if each food were rounded first
        expect(daysCalories(aServedRation({ pellets, wetFoods: [] }))).toBe(21);
    });
});
