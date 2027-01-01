import { describe, expect, it } from 'vitest';
import { theShippedCatalog } from '@/domain/mocks/theShippedCatalog';
import { aCatWithMealCans } from '@/domain/mocks/aCatWithMealCans';
import { aFood } from '@/domain/mocks/aFood';
import { aWetFood } from '@/domain/mocks/aWetFood';
import { MAINTENANCE, workedMealCansCatA, workedMealCansCatB } from '@/domain/mocks/workedCats';
import { withDailyCans } from './catWithMealCans';

const CATALOG = theShippedCatalog();
// One quarter-Can of it is one gram, and one kcal.
const KCAL_A_QUARTER = aFood({ id: 'kcal-a-quarter', kind: 'wet', canGrams: 4, calorieFigure: 1000 });
const eatingQuarters = (morningQuarterCans: number, eveningQuarterCans: number, morningShare = 0) =>
    aCatWithMealCans({
        morningShare,
        wetFoods: [{ foodId: 'kcal-a-quarter', morningQuarterCans, eveningQuarterCans }],
    });

describe('withDailyCans', () => {
    it('gives Cat A the Morning share of the whole day its Meals gave, 66 kcal of 144: 60% becomes 45%', () => {
        expect(withDailyCans(workedMealCansCatA(), CATALOG).morningShare).toBe(45);
    });

    it('gives Cat B the Morning share of the whole day its Meals gave, 102 kcal of 222: 60% becomes 45%', () => {
        expect(withDailyCans(workedMealCansCatB(), CATALOG).morningShare).toBe(45);
    });

    it('rounds the Morning share to the nearest 5%, a half up', () => {
        const catalog = [KCAL_A_QUARTER];

        expect(withDailyCans(eatingQuarters(19, 21), catalog).morningShare).toBe(50);
        expect(withDailyCans(eatingQuarters(47, 53), catalog).morningShare).toBe(45);
    });

    it('counts the morning grams those Meals served, to the gram, a half up: 5 g at 50% served 3 g, so 60%', () => {
        const cat = aCatWithMealCans({ morningShare: 50, pellets: [{ foodId: 'kcal-a-gram', dailyGrams: 5 }] });

        expect(withDailyCans(cat, [aFood({ id: 'kcal-a-gram' })]).morningShare).toBe(60);
    });

    it('keeps the Morning share of a Cat with no food, or one served no calories', () => {
        expect(withDailyCans(aCatWithMealCans({ morningShare: 60 }), CATALOG).morningShare).toBe(60);
        expect(withDailyCans(eatingQuarters(0, 0, 60), [KCAL_A_QUARTER]).morningShare).toBe(60);
    });

    it('keeps the Morning share of a Cat with a food that has left the Food catalog', () => {
        expect(withDailyCans(workedMealCansCatA(), []).morningShare).toBe(60);
    });

    it('keeps the Morning share of a Cat with a food listed under the other kind', () => {
        const pelletsAsWet = aCatWithMealCans({
            morningShare: 60,
            wetFoods: [{ foodId: 'kcal-a-gram', morningQuarterCans: 1, eveningQuarterCans: 3 }],
        });
        const wetAsPellets = aCatWithMealCans({
            morningShare: 50,
            pellets: [{ foodId: 'kcal-a-quarter', dailyGrams: 5 }],
        });
        const catalog = [aFood({ id: 'kcal-a-gram' }), KCAL_A_QUARTER];

        expect(withDailyCans(pelletsAsWet, catalog).morningShare).toBe(60);
        expect(withDailyCans(wetAsPellets, catalog).morningShare).toBe(50);
    });

    it('keeps the Morning share of a Cat with one food read and another gone or listed under the other kind', () => {
        const withAlso = (foodId: string) =>
            aCatWithMealCans({
                morningShare: 60,
                wetFoods: [
                    { foodId: 'kcal-a-quarter', morningQuarterCans: 1, eveningQuarterCans: 3 },
                    { foodId, morningQuarterCans: 2, eveningQuarterCans: 2 },
                ],
            });
        const catalog = [aFood({ id: 'kcal-a-gram' }), KCAL_A_QUARTER];

        expect(withDailyCans(withAlso('gone'), catalog).morningShare).toBe(60);
        expect(withDailyCans(withAlso('kcal-a-gram'), catalog).morningShare).toBe(60);
    });

    it("gives each Wet food the day's Cans of both Meals, with the Serving time its Meals had", () => {
        const cat = aCatWithMealCans({
            wetFoods: [
                { foodId: 'morning-only', morningQuarterCans: 3, eveningQuarterCans: 0 },
                { foodId: 'evening-only', column: MAINTENANCE, morningQuarterCans: 0, eveningQuarterCans: 4 },
                { foodId: 'both-meals', morningQuarterCans: 1, eveningQuarterCans: 2 },
            ],
        });

        expect(withDailyCans(cat, []).wetFoods).toEqual([
            aWetFood({ foodId: 'morning-only', dailyQuarterCans: 3, servingTime: 'morning' }),
            aWetFood({ foodId: 'evening-only', column: MAINTENANCE, dailyQuarterCans: 4, servingTime: 'evening' }),
            aWetFood({ foodId: 'both-meals', dailyQuarterCans: 3, servingTime: 'both' }),
        ]);
    });

    it('serves a Wet food with no Can at either Meal in the evening, as a Wet food just added', () => {
        expect(withDailyCans(eatingQuarters(0, 0), [KCAL_A_QUARTER]).wetFoods).toEqual([
            aWetFood({ foodId: 'kcal-a-quarter', dailyQuarterCans: 0, servingTime: 'evening' }),
        ]);
    });

    it('keeps everything else of the Cat', () => {
        const weighed = workedMealCansCatB({ measuredWeightLb: 12.8, calorieTarget: 205 });

        expect(withDailyCans(weighed, CATALOG)).toMatchObject({
            id: 'cat-b',
            name: 'Cat B',
            activityLevel: 'low',
            pellets: [{ foodId: 'appetite-control-care', dailyGrams: 52 }],
            measuredWeightLb: 12.8,
            calorieTarget: 205,
        });
    });
});
