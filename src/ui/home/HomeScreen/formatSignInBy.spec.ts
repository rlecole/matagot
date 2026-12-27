import { describe, expect, it } from 'vitest';
import { formatSignInBy } from './formatSignInBy';

describe('formatSignInBy', () => {
    it('gives the month, the day of the month and the year', () => {
        expect(formatSignInBy(new Date(2027, 5, 26))).toBe('June 26, 2027');
    });
});
