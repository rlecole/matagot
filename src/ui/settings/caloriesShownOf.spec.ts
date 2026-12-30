import { describe, expect, it } from 'vitest';
import { caloriesShownOf } from './caloriesShownOf';

describe('caloriesShownOf', () => {
    it("gives the food's own calories, and none for a food that has none", () => {
        const shown = [
            { foodId: 'a', kcal: 10 },
            { foodId: 'b', kcal: 20, percentOfTarget: 5 },
        ];

        expect(caloriesShownOf(shown, 'b')).toEqual({ foodId: 'b', kcal: 20, percentOfTarget: 5 });
        expect(caloriesShownOf(shown, 'c')).toBeUndefined();
    });
});
