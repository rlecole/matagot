import { describe, expect, it } from 'vitest';
import { dateToSignInBy } from './dateToSignInBy';

describe('dateToSignInBy', () => {
    it('falls six months after the sign-in', () => {
        expect(dateToSignInBy(new Date(2026, 11, 26))).toEqual(new Date(2027, 5, 26));
    });

    it('falls on the last day of the month when that month is shorter', () => {
        expect(dateToSignInBy(new Date(2026, 7, 31))).toEqual(new Date(2027, 1, 28));
    });
});
