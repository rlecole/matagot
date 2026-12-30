import { describe, expect, it } from 'vitest';
import { DomainError } from '@/domain/domainError';
import { problemToShow } from './problemToShow';

describe('problemToShow', () => {
    it("gives an expected failure's own message, and the words given for any other failure", () => {
        expect(problemToShow(new DomainError('upstream', 'Drive cannot be reached.'), 'Try again.')).toBe(
            'Drive cannot be reached.',
        );
        expect(problemToShow(new TypeError('bug'), 'Try again.')).toBe('Try again.');
    });
});
