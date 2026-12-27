import { DomainError } from '@/domain/domainError';
import type { GoogleAccount } from '../googleAccount';

export type OwnerAnswer = { agrees: true; token: string } | { agrees: false; problem: string };

// Google's window, answered the way the test says the Owner answers it.
export const fakeGoogleAccount = (answer: OwnerAnswer): GoogleAccount => ({
    requestAccess: () =>
        answer.agrees ? Promise.resolve(answer.token) : Promise.reject(new DomainError('upstream', answer.problem)),
});
