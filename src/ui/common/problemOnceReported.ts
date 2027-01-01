import { DomainError } from '@/domain/domainError';

// What the Owner is told of a failure: an expected one says what to do. Any other is a bug: the Owner gets the
// caller's words, and the browser gets the error, which would be lost otherwise. Call it once for each failure.
export const problemOnceReported = (error: unknown, unexpected: string): string => {
    if (error instanceof DomainError) {
        return error.message;
    }
    reportError(error);
    return unexpected;
};
