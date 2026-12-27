import { describe, expect, it } from 'vitest';
import type { Cat } from './cat';
import { DomainError } from './domainError';
import { parseFoodCatalog } from './foodCatalog';
import shippedCatalog from './foodCatalogFile.json';
import { aCat } from './mocks/aCat';
import { aFood } from './mocks/aFood';
import { ration } from './ration';

const CATALOG = parseFoodCatalog(shippedCatalog);
const PROGRAM_60 = aFood({ id: 'program-60', guide: { columns: 'activity', rows: [{ lb: 13, grams: { low: 60 } }] } });

const WET_85 = aFood({
    id: 'wet-85',
    kind: 'wet',
    canGrams: 85,
    guide: { columns: 'activity', rows: [{ lb: 11, grams: { low: 85 } }] },
});

const catA = (fields: Partial<Cat> = {}): Cat =>
    aCat({
        portionSize: 80,
        activityLevel: 'low',
        referenceWeightLb: 11,
        morningShare: 60,
        pellets: [{ foodId: 'digestive-care', share: 100 }],
        wetFoods: [{ foodId: 'digestive-care-loaf', morningQuarterCans: 0, eveningQuarterCans: 2 }],
        ...fields,
    });

const catB = (fields: Partial<Cat> = {}): Cat =>
    aCat({
        portionSize: 108,
        activityLevel: 'low',
        referenceWeightLb: 13,
        morningShare: 60,
        pellets: [{ foodId: 'appetite-control-care', share: 100 }],
        wetFoods: [
            {
                foodId: 'satiety-support',
                column: 'Post Weight-loss Maintenance',
                morningQuarterCans: 4,
                eveningQuarterCans: 0,
            },
        ],
        ...fields,
    });

const failureOf = (cat: Cat): unknown => {
    try {
        ration(cat, CATALOG);
    } catch (error: unknown) {
        return error;
    }
    return undefined;
};

describe('ration', () => {
    it('gives Cat A 30 g of Pellets, 18 g in the morning and 12 g in the evening', () => {
        expect(ration(catA(), CATALOG)).toMatchObject({
            pellets: [{ food: { id: 'digestive-care' }, dailyGrams: 30, morningGrams: 18, eveningGrams: 12 }],
        });
    });

    it('gives Cat B 52 g of Pellets, 31 g in the morning and 21 g in the evening', () => {
        expect(ration(catB(), CATALOG)).toMatchObject({
            pellets: [{ food: { id: 'appetite-control-care' }, dailyGrams: 52, morningGrams: 31, eveningGrams: 21 }],
        });
    });

    it('gives Cat A 10 g of Pellets, 6 g and 4 g, with one and a half Cans', () => {
        const wetFoods = [{ foodId: 'digestive-care-loaf', morningQuarterCans: 2, eveningQuarterCans: 4 }];

        expect(ration(catA({ wetFoods }), CATALOG)).toMatchObject({
            pellets: [{ dailyGrams: 10, morningGrams: 6, eveningGrams: 4 }],
        });
    });

    it('reads a Wet food by Activity level when its guide is organised by it, whatever column is stored', () => {
        const wetFoods = [
            { foodId: 'digestive-care-loaf', column: 'Weight Loss', morningQuarterCans: 0, eveningQuarterCans: 2 },
        ];

        expect(ration(catA({ wetFoods }), CATALOG)).toMatchObject({ pellets: [{ dailyGrams: 30 }] });
    });

    it('counts the Cans of every Wet food in the wet part of the day', () => {
        const wetFoods = [
            { foodId: 'digestive-care-loaf', morningQuarterCans: 0, eveningQuarterCans: 2 },
            { foodId: 'wet-85', morningQuarterCans: 1, eveningQuarterCans: 0 },
        ];

        // 50 x (0.80 - 42.5/215 - 21.25/85) = 17.6
        expect(ration(catA({ wetFoods }), [...CATALOG, WET_85])).toMatchObject({ pellets: [{ dailyGrams: 18 }] });
    });

    it('rounds each pellet food on its own, from its own Program and Share', () => {
        const pellets = [
            { foodId: 'appetite-control-care', share: 50 },
            { foodId: 'program-60', share: 50 },
        ];

        expect(ration(catB({ pellets }), [...CATALOG, PROGRAM_60])).toMatchObject({
            pellets: [{ dailyGrams: 26 }, { dailyGrams: 24 }],
        });
    });

    it("gives 0 g of Pellets, Over target with its Day's percentage, when the Wet food alone is above", () => {
        const wetFoods = [{ foodId: 'digestive-care-loaf', morningQuarterCans: 8, eveningQuarterCans: 12 }];

        expect(ration(catA({ wetFoods }), CATALOG)).toMatchObject({
            pellets: [{ dailyGrams: 0, morningGrams: 0, eveningGrams: 0 }],
            dayPercentage: 198,
            isOverTarget: true,
        });
    });

    it("is not Over target, and its Day's percentage is the Portion size, while Pellets have room", () => {
        expect(ration(catA(), CATALOG)).toMatchObject({ dayPercentage: 80, isOverTarget: false });
    });

    it('rounds a half gram up in the morning, so that the two Meals add up to the daily grams', () => {
        expect(ration(catA({ portionSize: 50, morningShare: 50, wetFoods: [] }), CATALOG)).toMatchObject({
            pellets: [{ dailyGrams: 25, morningGrams: 13, eveningGrams: 12 }],
        });
    });

    it('leaves the Pellets unchanged when Cans move between morning and evening', () => {
        const split = (morningQuarterCans: number, eveningQuarterCans: number): Cat =>
            catA({ wetFoods: [{ foodId: 'digestive-care-loaf', morningQuarterCans, eveningQuarterCans }] });

        const allInTheMorning = ration(split(3, 0), CATALOG);

        // 50 x (0.80 - 63.75/215) = 25.2
        expect(allInTheMorning).toHaveProperty('pellets', [expect.objectContaining({ dailyGrams: 25 })]);
        expect(ration(split(1, 2), CATALOG)).toHaveProperty(
            'pellets',
            allInTheMorning.kind === 'served' && allInTheMorning.pellets,
        );
    });

    it('is not Over target when the Wet food alone makes exactly the Portion size', () => {
        const wetFoods = [{ foodId: 'wet-85', morningQuarterCans: 4, eveningQuarterCans: 0 }];

        expect(ration(catA({ portionSize: 100, wetFoods }), [...CATALOG, WET_85])).toMatchObject({
            pellets: [{ dailyGrams: 0 }],
            dayPercentage: 100,
            isOverTarget: false,
        });
    });

    it('gives each Wet food with its quarter-Cans at each Meal', () => {
        expect(ration(catA(), CATALOG)).toMatchObject({
            wetFoods: [{ food: { id: 'digestive-care-loaf' }, morningQuarterCans: 0, eveningQuarterCans: 2 }],
        });
    });

    it("gives a Cat with no Pellets the Day's percentage of its Wet food alone", () => {
        expect(ration(catA({ pellets: [] }), CATALOG)).toMatchObject({ dayPercentage: 20, isOverTarget: false });
    });

    it('gives a Cat with no Pellets and one Wet food its Nearest Can count', () => {
        expect(ration(catA({ pellets: [] }), CATALOG)).toMatchObject({
            nearestCanCount: { quarterCans: 8, dayPercentage: 79 },
        });
    });

    it('rounds the Nearest Can count up from above half a quarter-Can', () => {
        // 0.85 x 215 / 21.25 = 8.6 quarter-Cans; 9 x 21.25 / 215 = 89%
        expect(ration(catA({ portionSize: 85, pellets: [] }), CATALOG)).toMatchObject({
            nearestCanCount: { quarterCans: 9, dayPercentage: 89 },
        });
    });

    it('gives no Nearest Can count to a Cat that eats Pellets, or several Wet foods', () => {
        const loaf = { foodId: 'digestive-care-loaf', morningQuarterCans: 0, eveningQuarterCans: 2 };
        const twoWetFoods = catA({ pellets: [], wetFoods: [loaf, loaf] });

        expect(ration(catA(), CATALOG)).not.toHaveProperty('nearestCanCount');
        expect(ration(twoWetFoods, CATALOG)).not.toHaveProperty('nearestCanCount');
    });

    it('reports a Cat with no food', () => {
        expect(ration(aCat({ pellets: [], wetFoods: [] }), CATALOG)).toEqual({ kind: 'no-food' });
    });

    it('refuses, naming the food, a food with no row at the Reference weight', () => {
        const failure = failureOf(catA({ referenceWeightLb: 12, wetFoods: [] }));

        expect(failure).toBeInstanceOf(DomainError);
        expect(failure).toHaveProperty('kind', 'invalid');
        expect(String(failure)).toMatch(/Digestive Care/);
    });

    it('refuses, naming the food, a food with no column for the Cat', () => {
        const satiety = { foodId: 'satiety-support', morningQuarterCans: 4, eveningQuarterCans: 0 };
        const noneChosen = failureOf(catB({ wetFoods: [satiety] }));
        const notInTheGuide = failureOf(catB({ wetFoods: [{ ...satiety, column: 'Weight Maintenance' }] }));

        expect(noneChosen).toBeInstanceOf(DomainError);
        expect(noneChosen).toHaveProperty('kind', 'invalid');
        expect(String(noneChosen)).toMatch(/Satiety Support/);
        expect(notInTheGuide).toBeInstanceOf(DomainError);
        expect(String(notInTheGuide)).toMatch(/Satiety Support/);
    });

    it('refuses, naming the food, a food the Food catalog does not hold or holds as another kind', () => {
        const unknown = failureOf(catA({ pellets: [{ foodId: 'gone', share: 100 }] }));
        const pelletsAsWet = failureOf(
            catA({ wetFoods: [{ foodId: 'digestive-care', morningQuarterCans: 2, eveningQuarterCans: 0 }] }),
        );

        expect(unknown).toBeInstanceOf(DomainError);
        expect(unknown).toHaveProperty('kind', 'invalid');
        expect(String(unknown)).toMatch(/gone/);
        expect(pelletsAsWet).toBeInstanceOf(DomainError);
        expect(pelletsAsWet).toHaveProperty('kind', 'invalid');
        expect(String(pelletsAsWet)).toMatch(/digestive-care/);
    });
});
