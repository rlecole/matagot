import { describe, expect, it, vi } from 'vitest';
import { DomainError } from '@/domain/domainError';
import { problemOnceReported } from './problemOnceReported';

describe('problemOnceReported', () => {
    it("gives an expected failure's own message, without its cause, and reports nothing", () => {
        const reported = vi.fn();
        vi.stubGlobal('reportError', reported);

        const failure = new DomainError('upstream', 'Drive cannot be reached.', { cause: new TypeError('dropped') });

        expect(problemOnceReported(failure, 'Try again.')).toBe('Drive cannot be reached.');
        expect(reported).not.toHaveBeenCalled();
    });

    it('gives the words given for any other failure, and reports that error once', () => {
        const reported = vi.fn();
        vi.stubGlobal('reportError', reported);
        const bug = new TypeError('bug');

        expect(problemOnceReported(bug, 'Try again.')).toBe('Try again.');
        expect(reported).toHaveBeenCalledOnce();
        expect(reported.mock.calls[0][0]).toBe(bug);
    });
});
