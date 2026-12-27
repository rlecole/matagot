import { describe, expect, it } from 'vitest';
import { DomainError } from './domainError';

describe('DomainError', () => {
    it('carries the kind a caller branches on, with its message and cause', () => {
        const cause = new Error('underlying');

        const error = new DomainError('not-found', 'No such food', { cause });

        expect(error).toBeInstanceOf(Error);
        expect(error.name).toBe('DomainError');
        expect(error.kind).toBe('not-found');
        expect(error.message).toBe('No such food');
        expect(error.cause).toBe(cause);
    });
});
