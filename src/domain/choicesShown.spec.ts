import { describe, expect, it } from 'vitest';
import { offeredOrNone } from './choicesShown';
import { DomainError } from './domainError';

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
