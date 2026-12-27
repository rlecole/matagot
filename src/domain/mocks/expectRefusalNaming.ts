import { expect } from 'vitest';
import { DomainError } from '../domainError';

export const expectRefusalNaming = (food: RegExp, run: () => unknown): void => {
    let failure: unknown;
    try {
        run();
    } catch (error: unknown) {
        failure = error;
    }
    expect(failure).toBeInstanceOf(DomainError);
    expect(failure).toHaveProperty('kind', 'invalid');
    expect(String(failure)).toMatch(food);
};
