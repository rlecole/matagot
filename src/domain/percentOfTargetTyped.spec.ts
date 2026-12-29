import { describe, expect, it } from 'vitest';
import { parseFoodCatalog } from './foodCatalog';
import shippedCatalog from './foodCatalogFile.json';
import { aCat } from './mocks/aCat';
import { aFood } from './mocks/aFood';
import { aPellets } from './mocks/aPellets';
import { workedCatB } from './mocks/workedCats';
import { changePercentOfTarget } from './percentOfTargetTyped';

const SHIPPED_CATALOG = parseFoodCatalog(shippedCatalog);

// Appetite Control Care is 3302 kcal/kg.
const CAT_B_AT_225 = workedCatB({ calorieTarget: 225 });

const gramsOfAppetiteControlCare = (text: string) =>
    changePercentOfTarget(CAT_B_AT_225, SHIPPED_CATALOG, 'appetite-control-care', text)?.pellets[0]?.dailyGrams;

// Every food is 1000 kcal/kg: at a Calorie target of 5, each percent is 0.05 g.
const CATALOG = [aFood({ id: 'pellets-1' }), aFood({ id: 'pellets-2' })];
const AT_5 = aCat({
    calorieTarget: 5,
    pellets: [aPellets({ foodId: 'pellets-1', dailyGrams: 26 }), aPellets({ foodId: 'pellets-2', dailyGrams: 24 })],
});

describe('changePercentOfTarget', () => {
    it.each([
        { percent: '40', grams: 27 },
        { percent: '30', grams: 20 },
    ])('gives Cat B, at a target of 225, $grams g of Appetite Control Care for $percent%', ({ percent, grams }) => {
        expect(gramsOfAppetiteControlCare(percent)).toBe(grams);
    });

    it('changes only the food the percent is typed for', () => {
        expect(changePercentOfTarget(AT_5, CATALOG, 'pellets-2', '40')?.pellets).toStrictEqual([
            aPellets({ foodId: 'pellets-1', dailyGrams: 26 }),
            aPellets({ foodId: 'pellets-2', dailyGrams: 2 }),
        ]);
    });

    it('gives the whole gram, a half up', () => {
        // 0.5 g and 1.5 g.
        expect(changePercentOfTarget(AT_5, CATALOG, 'pellets-1', '10')?.pellets[0]?.dailyGrams).toBe(1);
        expect(changePercentOfTarget(AT_5, CATALOG, 'pellets-1', '30')?.pellets[0]?.dailyGrams).toBe(2);
    });

    it('keeps an exact half gram exact whatever the Calorie figure', () => {
        // 68% of 190 kcal is 129.2 kcal: 42.5 g at 3040 kcal/kg.
        const cat = aCat({ calorieTarget: 190, pellets: [aPellets({ foodId: 'pellets-1', dailyGrams: 1 })] });
        const catalog = [aFood({ id: 'pellets-1', calorieFigure: 3040 })];
        expect(changePercentOfTarget(cat, catalog, 'pellets-1', '68')?.pellets[0]?.dailyGrams).toBe(43);
    });

    it('accepts a percent above 100', () => {
        // 337.5 kcal at 3302 kcal/kg: 102.2 g.
        expect(gramsOfAppetiteControlCare('150')).toBe(102);
    });

    it('reads a cleared field as 0 g', () => {
        expect(gramsOfAppetiteControlCare('')).toBe(0);
    });

    it.each(['4.5', '-1', '1e3', 'x'])('refuses "%s" as the daily grams field does', (text) => {
        expect(changePercentOfTarget(CAT_B_AT_225, SHIPPED_CATALOG, 'appetite-control-care', text)).toBeUndefined();
    });

    it('changes nothing for a Cat with no Calorie target', () => {
        expect(changePercentOfTarget(workedCatB(), SHIPPED_CATALOG, 'appetite-control-care', '40')).toBeUndefined();
    });

    it('changes nothing for a food that has left the Food catalog, or that it holds as a Wet food', () => {
        const catalog = [aFood({ id: 'pellets-1', kind: 'wet' })];

        expect(changePercentOfTarget(AT_5, catalog, 'pellets-1', '40')).toBeUndefined();
        expect(changePercentOfTarget(AT_5, catalog, 'pellets-2', '40')).toBeUndefined();
    });
});
