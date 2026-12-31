import { describe, expect, it } from 'vitest';
import { DomainError } from '../domainError';
import { theValueOf } from './theValueOf';

describe('theValueOf', () => {
    it('fails the test with the message of the refusal returned in place of a value', () => {
        const refusal = new DomainError('invalid', 'Food catalog: a food has no identifier.');

        expect(() => theValueOf(refusal)).toThrow('Food catalog: a food has no identifier.');
    });
});
