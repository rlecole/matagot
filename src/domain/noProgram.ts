import { DomainError } from './domainError';

// A food of a Cat that has no Program for it: the spec refuses the whole Ration and names the food.
export class NoProgram extends DomainError {
    readonly foodName: string;

    constructor(foodName: string, options?: ErrorOptions) {
        super('invalid', `${foodName} has no Program for this Cat.`, options);
        this.name = 'NoProgram';
        this.foodName = foodName;
    }
}
