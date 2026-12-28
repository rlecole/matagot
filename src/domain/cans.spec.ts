import { describe, expect, it } from 'vitest';
import { type CanStep, stepCans } from './cans';
import type { Cat } from './cat';
import { daysCaloriesOf } from './daysCalories';
import { parseFoodCatalog } from './foodCatalog';
import shippedCatalog from './foodCatalogFile.json';
import { aCat } from './mocks/aCat';
import { aWetFood } from './mocks/aWetFood';

const CATALOG = parseFoodCatalog(shippedCatalog);

const eatingCans = (morningQuarterCans: number, eveningQuarterCans: number) =>
    aCat({
        wetFoods: [
            { foodId: 'other-wet', morningQuarterCans: 1, eveningQuarterCans: 1 },
            { foodId: 'stepped-wet', morningQuarterCans, eveningQuarterCans },
        ],
    });

describe('stepCans', () => {
    it("moves one Wet food's Cans at one Meal by a quarter-Can, the rest unchanged", () => {
        expect(
            stepCans(eatingCans(2, 3), { foodId: 'stepped-wet', meal: 'morning', direction: 'up' }, []).wetFoods,
        ).toEqual([
            { foodId: 'other-wet', morningQuarterCans: 1, eveningQuarterCans: 1 },
            { foodId: 'stepped-wet', morningQuarterCans: 3, eveningQuarterCans: 3 },
        ]);
        expect(
            stepCans(eatingCans(2, 3), { foodId: 'stepped-wet', meal: 'evening', direction: 'down' }, []).wetFoods[1],
        ).toEqual({
            foodId: 'stepped-wet',
            morningQuarterCans: 2,
            eveningQuarterCans: 2,
        });
    });

    it('never goes below no Can', () => {
        expect(
            stepCans(eatingCans(0, 0), { foodId: 'stepped-wet', meal: 'evening', direction: 'down' }, []).wetFoods[1],
        ).toMatchObject({
            eveningQuarterCans: 0,
        });
    });

    it('has no upper limit', () => {
        expect(
            stepCans(eatingCans(40, 0), { foodId: 'stepped-wet', meal: 'morning', direction: 'up' }, []).wetFoods[1],
        ).toMatchObject({
            morningQuarterCans: 41,
        });
    });
});

describe('stepCans, for the Pellets', () => {
    const MAINTENANCE = 'Post Weight-loss Maintenance';
    const MORE = { foodId: 'satiety-support', meal: 'evening', direction: 'up' } as const;
    const LESS = { ...MORE, direction: 'down' } as const;
    const MORE_FOR_CAT_A = { ...MORE, foodId: 'digestive-care-loaf' } as const;

    const catB = (eveningQuarterCans: number, ...pellets: Cat['pellets']): Cat =>
        aCat({
            referenceWeightLb: 13,
            pellets,
            wetFoods: [aWetFood({ foodId: 'satiety-support', column: MAINTENANCE, eveningQuarterCans })],
        });
    const catA = (eveningQuarterCans: number, ...pellets: Cat['pellets']): Cat =>
        aCat({ pellets, wetFoods: [aWetFood({ foodId: 'digestive-care-loaf', eveningQuarterCans })] });
    const gramsAfter = (cat: Cat, step: CanStep) =>
        stepCans(cat, step, CATALOG).pellets.map(({ dailyGrams }) => dailyGrams);

    it('takes the calories of one quarter-Can more from the Pellets: Cat B goes from 52 g to 48 g', () => {
        expect(gramsAfter(catB(4, { foodId: 'appetite-control-care', dailyGrams: 52 }), MORE)).toEqual([48]);
    });

    it('gives the calories of one quarter-Can less back to the Pellets: Cat B goes from 48 g to 52 g', () => {
        expect(gramsAfter(catB(5, { foodId: 'appetite-control-care', dailyGrams: 48 }), LESS)).toEqual([52]);
    });

    it('takes from each pellet food in proportion to its own calories, each rounded on its own', () => {
        const cat = catB(
            4,
            { foodId: 'appetite-control-care', dailyGrams: 26 },
            { foodId: 'digestive-care', dailyGrams: 24 },
        );

        expect(gramsAfter(cat, MORE)).toEqual([24, 22]);
        // An even split of the calories, or of the grams, would give 38 g and 2 g.
        const unevenCat = catB(
            4,
            { foodId: 'appetite-control-care', dailyGrams: 40 },
            { foodId: 'dental-care', dailyGrams: 4 },
        );
        expect(gramsAfter(unevenCat, MORE)).toEqual([37, 4]);
    });

    it("stops the Pellets at 0 g, the Day's calories rising past that", () => {
        const cat = catB(4, { foodId: 'appetite-control-care', dailyGrams: 3 });
        const stepped = stepCans(cat, MORE, CATALOG);

        expect(stepped.pellets).toEqual([{ foodId: 'appetite-control-care', dailyGrams: 0 }]);
        expect([daysCaloriesOf(cat, CATALOG), daysCaloriesOf(stepped, CATALOG)]).toEqual([60, 63]);
    });

    it("keeps Pellets that are at 0 g there: Cat A's day goes from 137 to 154 kcal", () => {
        const cat = catA(8, { foodId: 'digestive-care', dailyGrams: 0 });
        const stepped = stepCans(cat, MORE_FOR_CAT_A, CATALOG);

        expect(stepped.pellets).toEqual([{ foodId: 'digestive-care', dailyGrams: 0 }]);
        expect([daysCaloriesOf(cat, CATALOG), daysCaloriesOf(stepped, CATALOG)]).toEqual([137, 154]);
    });

    it('gives Pellets at 0 g nothing back when a Can is taken away: they have no calories to take back', () => {
        expect(gramsAfter(catB(4, { foodId: 'appetite-control-care', dailyGrams: 0 }), LESS)).toEqual([0]);
    });

    it("changes the Day's calories of a Cat with no Pellets: Cat A's goes from 34 to 51 kcal", () => {
        const cat = catA(2);
        const stepped = stepCans(cat, MORE_FOR_CAT_A, CATALOG);

        expect([daysCaloriesOf(cat, CATALOG), daysCaloriesOf(stepped, CATALOG)]).toEqual([34, 51]);
    });

    it('leaves the Pellets as they are when the step changes no Can', () => {
        expect(gramsAfter(catB(0, { foodId: 'appetite-control-care', dailyGrams: 52 }), LESS)).toEqual([52]);
    });

    it('steps only the Cans of a Cat whose food left the Food catalog', () => {
        const cat = catB(4, { foodId: 'gone-from-the-catalog', dailyGrams: 52 });

        expect(stepCans(cat, MORE, CATALOG)).toMatchObject({
            pellets: [{ dailyGrams: 52 }],
            wetFoods: [{ eveningQuarterCans: 5 }],
        });
    });
});
