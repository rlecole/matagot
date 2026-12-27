import { describe, expect, it } from 'vitest';
import { DomainError, problemToShow } from './domainError';

describe('DomainError', () => {
    it('carries the kind a caller branches on, with its message and cause', () => {
        const cause = new Error('underlying');

        const error = new DomainError('not-found', 'No such Cat', { cause });

        expect(error).toBeInstanceOf(Error);
        expect(error.name).toBe('DomainError');
        expect(error.kind).toBe('not-found');
        expect(error.message).toBe('No such Cat');
        expect(error.cause).toBe(cause);
    });
});

describe('problemToShow', () => {
    it("gives an expected failure's own message, and the words given for any other failure", () => {
        expect(problemToShow(new DomainError('upstream', 'Drive cannot be reached.'), 'Try again.')).toBe(
            'Drive cannot be reached.',
        );
        expect(problemToShow(new TypeError('bug'), 'Try again.')).toBe('Try again.');
    });
});
