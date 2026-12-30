import { expect } from 'vitest';
import { DomainError } from '../domainError';

// A value the code under test returns: a refusal in its place fails the test.
export const theValueOf = <T>(valueOrRefusal: T | DomainError): T => {
    if (valueOrRefusal instanceof DomainError) {
        return expect.unreachable(valueOrRefusal.message);
    }
    return valueOrRefusal;
};
