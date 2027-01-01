import { describe, expect, it } from 'vitest';
import { aCat } from '@/domain/mocks/aCat';
import { aSettingsFile } from '@/domain/mocks/aSettingsFile';
import { isTryOut } from './tryOut';

const withCans = (dailyQuarterCans: number, column?: string) =>
    aSettingsFile({
        cats: [aCat({ wetFoods: [{ foodId: 'wet-food', column, dailyQuarterCans, servingTime: 'evening' }] })],
    });

describe('isTryOut', () => {
    it('is not a try-out when the shown Settings hold the same values as the saved ones', () => {
        expect(isTryOut(withCans(2), withCans(2))).toBe(false);
    });

    it('is not a try-out when the same values were set in another order', () => {
        const wetFood = { foodId: 'wet-food', dailyQuarterCans: 2, servingTime: 'evening' } as const;
        const sameInAnotherOrder = { servingTime: 'evening', dailyQuarterCans: 2, foodId: 'wet-food' } as const;

        expect(
            isTryOut(
                aSettingsFile({ cats: [aCat({ wetFoods: [sameInAnotherOrder] })] }),
                aSettingsFile({ cats: [aCat({ wetFoods: [wetFood] })] }),
            ),
        ).toBe(false);
    });

    it('is a try-out when one value somewhere differs', () => {
        expect(isTryOut(withCans(3), withCans(2))).toBe(true);
        expect(isTryOut(withCans(2, 'Some column'), withCans(2, 'Other column'))).toBe(true);
    });

    it('is a try-out when a Cat or a food is added or removed', () => {
        const twoCats = aSettingsFile({ cats: [aCat({ id: 'cat-a' }), aCat({ id: 'cat-b' })] });
        const oneCat = aSettingsFile({ cats: [aCat({ id: 'cat-a' })] });

        expect(isTryOut(twoCats, oneCat)).toBe(true);
        expect(isTryOut(oneCat, twoCats)).toBe(true);
        expect(isTryOut(withCans(2), withCans(2, 'Some column'))).toBe(true);
        expect(isTryOut(withCans(2, 'Some column'), withCans(2))).toBe(true);
    });
});
