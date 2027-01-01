import { describe, expect, it, vi } from 'vitest';
import { DomainError } from '@/domain/domainError';
import { problemOnceReported } from './problemOnceReported';

describe('problemOnceReported', () => {
    it("gives an expected failure's own message, and the words given for any other failure", () => {
        vi.stubGlobal('reportError', vi.fn());

        expect(problemOnceReported(new DomainError('upstream', 'Drive cannot be reached.'), 'Try again.')).toBe(
            'Drive cannot be reached.',
        );
        expect(problemOnceReported(new TypeError('bug'), 'Try again.')).toBe('Try again.');
    });
});
