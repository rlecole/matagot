import { describe, expect, it } from 'vitest';
import { theShippedCatalog } from '@/domain/mocks/theShippedCatalog';
import { aFood } from '@/domain/mocks/aFood';
import { aWetFood } from '@/domain/mocks/aWetFood';
import { MAINTENANCE, workedCatA, CAT_A_WET_FOOD, workedCatB } from '@/domain/mocks/workedCats';
import { calorieSuggestionsOf } from './calorieSuggestions';

const CATALOG = theShippedCatalog();

// A Wet food whose guide gives that many grams at 11 lb in the low column.
const aWetFoodGiving = (id: string, low: number) =>
    aFood({ id, kind: 'wet', guide: { columns: 'activity', rows: [{ lb: 11, grams: { low } }] } });

describe('calorieSuggestionsOf', () => {
    it("gives each food's Guide calories at the Measured weight, in whole kcal", () => {
        const cat = workedCatB({ measuredWeightLb: 12 });

        expect(calorieSuggestionsOf(cat, CATALOG).guideCalories).toEqual([
            { foodId: 'appetite-control-care', kcal: 201, isEstimate: false },
            { foodId: 'satiety-support', kcal: 168, isEstimate: false },
        ]);
    });

    it('marks Guide calories read beyond the guide as an estimate', () => {
        const cat = workedCatB({ measuredWeightLb: 8, wetFoods: [] });

        expect(calorieSuggestionsOf(cat, CATALOG).guideCalories).toEqual([
            { foodId: 'appetite-control-care', kcal: 152, isEstimate: true },
        ]);
    });

    it("reads each food in its own guide column, whatever the other foods' columns", () => {
        // At 11 lb: Digestive Care gives 62 g in its normal column, the Loaf 215 g in its low one.
        const cat = workedCatA({
            measuredWeightLb: 11,
            pellets: [{ foodId: 'digestive-care', column: 'normal', dailyGrams: 30 }],
            wetFoods: [aWetFood({ ...CAT_A_WET_FOOD, column: 'low' })],
        });

        expect(calorieSuggestionsOf(cat, CATALOG).guideCalories).toEqual([
            { foodId: 'digestive-care', kcal: 227, isEstimate: false },
            { foodId: 'digestive-care-loaf', kcal: 173, isEstimate: false },
        ]);
    });

    it('suggests the Calorie target at which the day is each food’s guide, each food keeping its share', () => {
        expect(calorieSuggestionsOf(workedCatB({ measuredWeightLb: 13 }), CATALOG).target).toEqual({
            status: 'suggested',
            kcal: 205,
            isEstimate: false,
        });
        expect(calorieSuggestionsOf(workedCatA({ measuredWeightLb: 11 }), CATALOG).target).toEqual({
            status: 'suggested',
            kcal: 181,
            isEstimate: false,
        });
    });

    it('marks the suggestion as an estimate when its only food is read beyond the guide', () => {
        const cat = workedCatB({ measuredWeightLb: 8, wetFoods: [] });

        expect(calorieSuggestionsOf(cat, CATALOG).target).toEqual({ status: 'suggested', kcal: 152, isEstimate: true });
    });

    it('marks the suggestion as an estimate when one of its two foods is read beyond the guide', () => {
        // At 8 lb Appetite Control Care is beyond its rows, Satiety Support inside them.
        const cat = workedCatB({ measuredWeightLb: 8 });

        expect(calorieSuggestionsOf(cat, CATALOG).target).toMatchObject({ status: 'suggested', isEstimate: true });
    });

    it('moves the suggestion when the mix changes', () => {
        const wetFoodOnly = workedCatB({ measuredWeightLb: 13, pellets: [] });

        expect(calorieSuggestionsOf(wetFoodOnly, CATALOG).target).toEqual({
            status: 'suggested',
            kcal: 177,
            isEstimate: false,
        });
    });

    it("suggests the plain average of the foods' Guide calories when every amount is zero", () => {
        const unserved = workedCatB({
            measuredWeightLb: 13,
            pellets: [{ foodId: 'appetite-control-care', column: 'low', dailyGrams: 0 }],
            wetFoods: [aWetFood({ foodId: 'satiety-support', column: MAINTENANCE })],
        });

        expect(calorieSuggestionsOf(unserved, CATALOG).target).toEqual({
            status: 'suggested',
            kcal: 196,
            isEstimate: false,
        });
    });

    it('rounds the suggestion to the whole kcal, a half up', () => {
        // Two foods at 100 and 101 kcal with nothing served average 100.5 kcal.
        const catalog = [aWetFoodGiving('one', 100), aWetFoodGiving('other', 101)];
        const cat = workedCatA({
            measuredWeightLb: 11,
            pellets: [],
            wetFoods: [aWetFood({ foodId: 'one', column: 'low' }), aWetFood({ foodId: 'other', column: 'low' })],
        });

        expect(calorieSuggestionsOf(cat, catalog).target).toEqual({
            status: 'suggested',
            kcal: 101,
            isEstimate: false,
        });
    });

    it('works the suggestion out from the unrounded Guide calories', () => {
        // One Can each of foods at 100.4 and 101.4 kcal gives 100.89 kcal; their rounded 100 and 101 would give 100.49.
        const catalog = [aWetFoodGiving('one', 100.4), aWetFoodGiving('other', 101.4)];
        const oneCanOf = (foodId: string) => aWetFood({ foodId, column: 'low', dailyQuarterCans: 4 });
        const cat = workedCatA({ measuredWeightLb: 11, pellets: [], wetFoods: [oneCanOf('one'), oneCanOf('other')] });

        expect(calorieSuggestionsOf(cat, catalog).target).toEqual({
            status: 'suggested',
            kcal: 101,
            isEstimate: false,
        });
    });

    it('gives no suggestion and no Guide calories with no Measured weight', () => {
        expect(calorieSuggestionsOf(workedCatB({ measuredWeightLb: undefined }), CATALOG)).toEqual({
            guideCalories: [],
            target: { status: 'unweighed' },
        });
    });

    it('asks for a Measured weight before naming a food with no Feeding guide', () => {
        const otherBrand = aFood({ id: 'other-brand', name: 'Other brand', guide: undefined });
        const cat = workedCatB({ measuredWeightLb: undefined, pellets: [{ foodId: 'other-brand', dailyGrams: 10 }] });

        expect(calorieSuggestionsOf(cat, [...CATALOG, otherBrand]).target).toEqual({ status: 'unweighed' });
    });

    it('gives no suggestion to a Cat with no food', () => {
        expect(calorieSuggestionsOf(workedCatB({ measuredWeightLb: 13, pellets: [], wetFoods: [] }), CATALOG)).toEqual({
            guideCalories: [],
            target: { status: 'unavailable' },
        });
    });

    it('gives no suggestion, and asks for no Measured weight, to a Cat with no food and no Measured weight', () => {
        const cat = workedCatB({ measuredWeightLb: undefined, pellets: [], wetFoods: [] });

        expect(calorieSuggestionsOf(cat, CATALOG)).toEqual({ guideCalories: [], target: { status: 'unavailable' } });
    });

    it('gives no suggestion when a food has no Guide calories, and leaves that food out', () => {
        const unchosen = workedCatB({
            measuredWeightLb: 13,
            wetFoods: [aWetFood({ foodId: 'satiety-support', dailyQuarterCans: 4 })],
        });

        expect(calorieSuggestionsOf(unchosen, CATALOG)).toEqual({
            guideCalories: [{ foodId: 'appetite-control-care', kcal: 215, isEstimate: false }],
            target: { status: 'unavailable' },
        });
    });

    it('gives no suggestion to Cat B with a food of another brand that has no Feeding guide, naming that food', () => {
        const otherBrand = aFood({ id: 'other-brand', name: 'Other brand', calorieFigure: 3800, guide: undefined });
        const cat = workedCatB({
            measuredWeightLb: 13,
            pellets: [...workedCatB().pellets, { foodId: 'other-brand', dailyGrams: 10 }],
        });

        expect(calorieSuggestionsOf(cat, [...CATALOG, otherBrand])).toEqual({
            guideCalories: [
                { foodId: 'appetite-control-care', kcal: 215, isEstimate: false },
                { foodId: 'satiety-support', kcal: 177, isEstimate: false },
            ],
            target: { status: 'no-guide', foodName: 'Other brand' },
        });
    });

    it('gives no suggestion to Cat B with a Wet food that has no Feeding guide, naming that food', () => {
        const otherBrand = aFood({ id: 'other-brand-can', name: 'Other brand can', kind: 'wet', guide: undefined });
        const cat = workedCatB({
            measuredWeightLb: 13,
            wetFoods: [...workedCatB().wetFoods, aWetFood({ foodId: 'other-brand-can' })],
        });

        expect(calorieSuggestionsOf(cat, [...CATALOG, otherBrand]).target).toEqual({
            status: 'no-guide',
            foodName: 'Other brand can',
        });
    });

    it('names the first of two foods that have no Feeding guide', () => {
        const first = aFood({ id: 'first-pellets', name: 'First pellets', guide: undefined });
        const second = aFood({ id: 'second-can', name: 'Second can', kind: 'wet', guide: undefined });
        const cat = workedCatB({
            measuredWeightLb: 13,
            pellets: [{ foodId: 'first-pellets', dailyGrams: 52 }],
            wetFoods: [aWetFood({ foodId: 'second-can' })],
        });

        expect(calorieSuggestionsOf(cat, [...CATALOG, first, second]).target).toEqual({
            status: 'no-guide',
            foodName: 'First pellets',
        });
    });

    it('gives no suggestion to a Cat eating Pellets of the Food catalog as a Wet food', () => {
        const cat = workedCatB({
            measuredWeightLb: 13,
            wetFoods: [aWetFood({ foodId: 'digestive-care', column: 'normal' })],
        });

        expect(calorieSuggestionsOf(cat, CATALOG).target).toEqual({ status: 'unavailable' });
    });

    it('leaves out a food gone from the Food catalog that still holds a Guide column', () => {
        const cat = workedCatB({
            measuredWeightLb: 13,
            pellets: [{ foodId: 'a-missing-food', column: 'normal', dailyGrams: 52 }],
        });

        expect(calorieSuggestionsOf(cat, CATALOG).guideCalories).toEqual([
            { foodId: 'satiety-support', kcal: 177, isEstimate: false },
        ]);
    });
});
