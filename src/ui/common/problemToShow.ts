import { DomainError } from '@/domain/domainError';

// What the Owner is told of a failure: an expected one says what to do, any other gets the caller's words.
export const problemToShow = (error: unknown, unexpected: string): string =>
    error instanceof DomainError ? error.message : unexpected;
