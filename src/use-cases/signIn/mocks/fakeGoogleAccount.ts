import { DomainError } from '@/domain/domainError';
import type { GoogleAccount } from '../googleAccount';

export type OwnerAnswer =
    | { agrees: true; token: string }
    | { agrees: false; problem: string }
    // The window is still open: the Owner has not answered yet.
    | { isWindowOpen: true }
    // Google's library fails in a way the page does not expect.
    | { fails: Error };

const answered = (answer: OwnerAnswer): Promise<string> => {
    if ('isWindowOpen' in answer) {
        return new Promise<string>(() => undefined);
    }
    if ('fails' in answer) {
        return Promise.reject(answer.fails);
    }
    return answer.agrees ? Promise.resolve(answer.token) : Promise.reject(new DomainError('upstream', answer.problem));
};

// Google's window, answered the way the test says the Owner answers it: one answer per request, the last one
// for every request after it. `requests` counts the times Google was asked.
export const fakeGoogleAccount = (
    ...answers: [OwnerAnswer, ...OwnerAnswer[]]
): GoogleAccount & { readonly requests: number } => {
    let requests = 0;
    return {
        get requests() {
            return requests;
        },
        requestAccess: () => {
            const answer = answers[Math.min(requests, answers.length - 1)];
            requests += 1;
            return answered(answer);
        },
    };
};
