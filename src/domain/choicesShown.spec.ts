import { describe, expect, it } from 'vitest';
import { activityLevelOf, byActivityLevel, offeredOrNone, withCurrent } from './choicesShown';
import type { Cat } from './cat';
import { DomainError } from './domainError';

const byWeight = (one: number, other: number) => one - other;

describe('offeredOrNone', () => {
    it('gives the choices offered', () => {
        expect(offeredOrNone(() => [11, 13])).toEqual([11, 13]);
    });

    it("offers nothing when the Cat's choices are a typed failure, as for a food that left the Food catalog", () => {
        expect(
            offeredOrNone(() => {
                throw new DomainError('invalid', 'gone is not in the Food catalog.');
            }),
        ).toEqual([]);
    });

    it('lets any other failure through', () => {
        const bug = new TypeError('bug');

        expect(() =>
            offeredOrNone(() => {
                throw bug;
            }),
        ).toThrow(bug);
    });
});

describe('withCurrent', () => {
    it('leaves the choices as they are when they hold the value the Cat has', () => {
        expect(withCurrent([9, 11, 13], 11, byWeight)).toEqual([9, 11, 13]);
    });

    it('adds the value the Cat has in its place when it is not offered', () => {
        expect(withCurrent([9, 13], 11, byWeight)).toEqual([9, 11, 13]);
    });
});

describe('byActivityLevel', () => {
    it('orders Activity levels from low to high', () => {
        const levels: readonly Cat['activityLevel'][] = ['high', 'low', 'normal'];

        expect(levels.toSorted(byActivityLevel)).toEqual(['low', 'normal', 'high']);
    });
});

describe('activityLevelOf', () => {
    it('reads an Activity level', () => {
        expect(activityLevelOf('normal')).toBe('normal');
    });

    it('drops a value that is not an Activity level', () => {
        expect(activityLevelOf('medium')).toBeUndefined();
    });
});
