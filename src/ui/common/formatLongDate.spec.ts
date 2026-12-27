import { describe, expect, it } from 'vitest';
import { formatLongDate } from './formatLongDate';

describe('formatLongDate', () => {
    it('gives the month, the day of the month and the year', () => {
        expect(formatLongDate(new Date(2027, 5, 26))).toBe('June 26, 2027');
    });
});
