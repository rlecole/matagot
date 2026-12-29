import { DomainError } from './domainError';

// A Cat whose food left the Food catalog is offered nothing new: its card already shows the error.
export const offeredOrNone = <T>(choices: () => readonly T[]): readonly T[] => {
    try {
        return choices();
    } catch (error: unknown) {
        if (error instanceof DomainError) {
            return [];
        }
        throw error;
    }
};
