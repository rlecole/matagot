import { describe, expect, it } from 'vitest';
import { stepCans } from './cans';
import { aCat } from './mocks/aCat';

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
            stepCans(eatingCans(2, 3), { foodId: 'stepped-wet', meal: 'morning', direction: 'up' }).wetFoods,
        ).toEqual([
            { foodId: 'other-wet', morningQuarterCans: 1, eveningQuarterCans: 1 },
            { foodId: 'stepped-wet', morningQuarterCans: 3, eveningQuarterCans: 3 },
        ]);
        expect(
            stepCans(eatingCans(2, 3), { foodId: 'stepped-wet', meal: 'evening', direction: 'down' }).wetFoods[1],
        ).toEqual({
            foodId: 'stepped-wet',
            morningQuarterCans: 2,
            eveningQuarterCans: 2,
        });
    });

    it('never goes below no Can', () => {
        expect(
            stepCans(eatingCans(0, 0), { foodId: 'stepped-wet', meal: 'evening', direction: 'down' }).wetFoods[1],
        ).toMatchObject({
            eveningQuarterCans: 0,
        });
    });

    it('has no upper limit', () => {
        expect(
            stepCans(eatingCans(40, 0), { foodId: 'stepped-wet', meal: 'morning', direction: 'up' }).wetFoods[1],
        ).toMatchObject({
            morningQuarterCans: 41,
        });
    });
});
