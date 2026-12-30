import { expect } from 'vitest';
import { DomainError } from '../domainError';

// A value the code under test returns: a refusal in its place fails the test.
export function theValueOf<T>(valueOrRefusal: T): Exclude<T, DomainError>;
export function theValueOf(valueOrRefusal: unknown): unknown {
    if (valueOrRefusal instanceof DomainError) {
        return expect.unreachable(valueOrRefusal.message);
    }
    return valueOrRefusal;
}
