import { describe, expect, it } from 'vitest';
import { calorieSuggestionsOf } from './calorieSuggestions';
import type { Cat } from './cat';
import { parseFoodCatalog } from './foodCatalog';
import shippedCatalog from './foodCatalogFile.json';
import { aCat } from './mocks/aCat';
import { aFood } from './mocks/aFood';
import { aWetFood } from './mocks/aWetFood';

const CATALOG = parseFoodCatalog(shippedCatalog);

const MAINTENANCE = 'Post Weight-loss Maintenance';

// 30 g of Digestive Care and half a Can of Digestive Care Loaf in Sauce.
const catA = (fields: Partial<Cat> = {}): Cat =>
    aCat({
        measuredWeightLb: 11,
        activityLevel: 'low',
        referenceWeightLb: 11,
        portionSize: 80,
        pellets: [{ foodId: 'digestive-care', share: 100 }],
        wetFoods: [aWetFood({ foodId: 'digestive-care-loaf', eveningQuarterCans: 2 })],
        ...fields,
    });

// 52 g of Appetite Control Care and one Can of Satiety Support, maintenance column.
const catB = (fields: Partial<Cat> = {}): Cat =>
    aCat({
        measuredWeightLb: 13,
        activityLevel: 'low',
        referenceWeightLb: 13,
        portionSize: 108,
        pellets: [{ foodId: 'appetite-control-care', share: 100 }],
        wetFoods: [aWetFood({ foodId: 'satiety-support', column: MAINTENANCE, morningQuarterCans: 4 })],
        ...fields,
    });

describe('calorieSuggestionsOf', () => {
    it("gives each food's Guide calories at the Measured weight, in whole kcal", () => {
        const cat = catB({ measuredWeightLb: 12, referenceWeightLb: 11 });

        expect(calorieSuggestionsOf(cat, CATALOG).guideCalories).toEqual([
            { foodId: 'appetite-control-care', kcal: 201, isEstimate: false },
            { foodId: 'satiety-support', kcal: 168, isEstimate: false },
        ]);
    });

    it('marks Guide calories read beyond the guide as an estimate', () => {
        const cat = catB({ measuredWeightLb: 8, referenceWeightLb: 11, wetFoods: [] });

        expect(calorieSuggestionsOf(cat, CATALOG).guideCalories).toEqual([
            { foodId: 'appetite-control-care', kcal: 152, isEstimate: true },
        ]);
    });

    it('reads a food in the column of its Activity level', () => {
        // 62 g at 11 lb in the normal column.
        const cat = catA({ activityLevel: 'normal', wetFoods: [] });

        expect(calorieSuggestionsOf(cat, CATALOG).guideCalories).toEqual([
            { foodId: 'digestive-care', kcal: 227, isEstimate: false },
        ]);
    });

    it('suggests the Calorie target at which the day is each food’s guide, each food keeping its share', () => {
        expect(calorieSuggestionsOf(catB(), CATALOG).target).toEqual({ status: 'suggested', kcal: 205 });
        expect(calorieSuggestionsOf(catA(), CATALOG).target).toEqual({ status: 'suggested', kcal: 181 });
    });

    it('moves the suggestion when the mix changes', () => {
        const wetFoodOnly = catB({ pellets: [] });

        expect(calorieSuggestionsOf(wetFoodOnly, CATALOG).target).toEqual({ status: 'suggested', kcal: 177 });
    });

    it("suggests the plain average of the foods' Guide calories when every amount is zero", () => {
        // With no Can, a Portion size of 0% serves 0 g of Pellets.
        const unserved = catB({
            portionSize: 0,
            wetFoods: [aWetFood({ foodId: 'satiety-support', column: MAINTENANCE })],
        });

        expect(calorieSuggestionsOf(unserved, CATALOG).target).toEqual({ status: 'suggested', kcal: 196 });
    });

    it('rounds the suggestion to the whole kcal, a half up', () => {
        // Two foods at 100 and 101 kcal with nothing served average 100.5 kcal.
        const aWetFoodGiving = (id: string, low: number) =>
            aFood({ id, kind: 'wet', guide: { columns: 'activity', rows: [{ lb: 11, grams: { low } }] } });
        const catalog = [aWetFoodGiving('one', 100), aWetFoodGiving('other', 101)];
        const cat = catA({ pellets: [], wetFoods: [aWetFood({ foodId: 'one' }), aWetFood({ foodId: 'other' })] });

        expect(calorieSuggestionsOf(cat, catalog).target).toEqual({ status: 'suggested', kcal: 101 });
    });

    it('works the suggestion out from the unrounded Guide calories', () => {
        // One Can each of foods at 100.4 and 101.4 kcal gives 100.89 kcal; their rounded 100 and 101 would give 100.49.
        const aWetFoodGiving = (id: string, low: number) =>
            aFood({ id, kind: 'wet', guide: { columns: 'activity', rows: [{ lb: 11, grams: { low } }] } });
        const catalog = [aWetFoodGiving('one', 100.4), aWetFoodGiving('other', 101.4)];
        const oneCanOf = (foodId: string) => aWetFood({ foodId, eveningQuarterCans: 4 });
        const cat = catA({ pellets: [], wetFoods: [oneCanOf('one'), oneCanOf('other')] });

        expect(calorieSuggestionsOf(cat, catalog).target).toEqual({ status: 'suggested', kcal: 101 });
    });

    it('gives no suggestion and no Guide calories with no Measured weight', () => {
        expect(calorieSuggestionsOf(catB({ measuredWeightLb: undefined }), CATALOG)).toEqual({
            guideCalories: [],
            target: { status: 'unweighed' },
        });
    });

    it('gives no suggestion to a Cat with no food', () => {
        expect(calorieSuggestionsOf(catB({ pellets: [], wetFoods: [] }), CATALOG)).toEqual({
            guideCalories: [],
            target: { status: 'unavailable' },
        });
    });

    it('gives no suggestion when a food has no Guide calories, and leaves that food out', () => {
        const unchosen = catB({ wetFoods: [aWetFood({ foodId: 'satiety-support', morningQuarterCans: 4 })] });

        expect(calorieSuggestionsOf(unchosen, CATALOG)).toEqual({
            guideCalories: [{ foodId: 'appetite-control-care', kcal: 215, isEstimate: false }],
            target: { status: 'unavailable' },
        });
    });

    it('gives no suggestion to a Cat with a food that has no Program, and keeps its Guide calories', () => {
        const unplaced = catB({ referenceWeightLb: 12 });

        expect(calorieSuggestionsOf(unplaced, CATALOG)).toEqual({
            guideCalories: [
                { foodId: 'appetite-control-care', kcal: 215, isEstimate: false },
                { foodId: 'satiety-support', kcal: 177, isEstimate: false },
            ],
            target: { status: 'unavailable' },
        });
    });

    it('leaves out a food missing from the Food catalog', () => {
        const cat = catB({ pellets: [{ foodId: 'a-missing-food', share: 100 }] });

        expect(calorieSuggestionsOf(cat, CATALOG).guideCalories).toEqual([
            { foodId: 'satiety-support', kcal: 177, isEstimate: false },
        ]);
    });
});
