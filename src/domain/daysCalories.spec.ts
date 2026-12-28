import { describe, expect, it } from 'vitest';
import { daysCalories, daysCaloriesServed } from './daysCalories';
import { aCat } from './mocks/aCat';
import { aFood } from './mocks/aFood';
import { aRationPellets, aRationWetFood, aServedRation } from './mocks/aServedRation';

// All of it in the morning.
const pelletsOf = (calorieFigure: number, dailyGrams: number) =>
    aRationPellets({ food: aFood({ calorieFigure }), dailyGrams, morningGrams: dailyGrams, eveningGrams: 0 });

const wetFoodOf = (calorieFigure: number, canGrams: number, morningQuarterCans: number, eveningQuarterCans = 0) =>
    aRationWetFood({
        food: aFood({ kind: 'wet', calorieFigure, canGrams }),
        dailyQuarterCans: morningQuarterCans + eveningQuarterCans,
        morningQuarterCans,
        eveningQuarterCans,
    });

describe('daysCalories', () => {
    it("adds up each Pellets food's daily grams times its Calorie figure per kg", () => {
        const pellets = [pelletsOf(3659, 30), pelletsOf(3302, 20)];

        // 109.77 + 66.04 kcal
        expect(daysCalories(aServedRation({ pellets, wetFoods: [] }))).toBe(176);
    });

    it("counts a Wet food's grams as its quarter-Cans of both Meals times its Can size over four", () => {
        const wetFoods = [wetFoodOf(800, 100, 1, 2)];

        // 3 x 25 g x 0.8 kcal/g
        expect(daysCalories(aServedRation({ pellets: [], wetFoods }))).toBe(60);
    });

    it.each([
        { calorieFigure: 1050, kcal: 11 },
        { calorieFigure: 1049, kcal: 10 },
    ])('gives whole kcal, a half up: 10 g at $calorieFigure kcal/kg is $kcal', ({ calorieFigure, kcal }) => {
        expect(daysCalories(aServedRation({ pellets: [pelletsOf(calorieFigure, 10)], wetFoods: [] }))).toBe(kcal);
    });

    it('rounds the total once, not each of two Pellets foods', () => {
        const pellets = [pelletsOf(1040, 10), pelletsOf(1040, 10)];

        // 10.4 + 10.4 kcal: 21 on the total, 20 if each food were rounded first
        expect(daysCalories(aServedRation({ pellets, wetFoods: [] }))).toBe(21);
    });

    it('rounds the total once, not each Pellets food and each Wet food', () => {
        const ration = aServedRation({ pellets: [pelletsOf(1040, 10)], wetFoods: [wetFoodOf(1040, 40, 1)] });

        // 10.4 + 10.4 kcal: 21 on the total, 20 if each food or each kind were rounded first
        expect(daysCalories(ration)).toBe(21);
    });
});

describe('daysCaloriesServed', () => {
    const catalog = [aFood({ id: 'pellets', calorieFigure: 3659 })];

    it("gives the Day's calories of the Ration the Cat is served", () => {
        // 50 g at 3659 kcal/kg: 182.95 kcal.
        expect(daysCaloriesServed(aCat({ pellets: [{ foodId: 'pellets', dailyGrams: 50 }] }), catalog)).toBe(183);
    });

    it('counts a food of another brand with a Calorie figure and no Feeding guide', () => {
        const otherBrand = aFood({ id: 'other-brand', calorieFigure: 3800, guide: undefined });
        const cat = aCat({
            pellets: [
                { foodId: 'pellets', dailyGrams: 50 },
                { foodId: 'other-brand', dailyGrams: 10 },
            ],
        });

        // 182.95 kcal and 38 kcal.
        expect(daysCaloriesServed(cat, [...catalog, otherBrand])).toBe(221);
    });

    it.each([
        { case: 'no food', cat: aCat({ pellets: [], wetFoods: [] }) },
        { case: 'a food not in the Food catalog', cat: aCat({ pellets: [{ foodId: 'gone', dailyGrams: 50 }] }) },
    ])('gives none for a Cat with $case, served nothing', ({ cat }) => {
        expect(daysCaloriesServed(cat, catalog)).toBeUndefined();
    });
});
