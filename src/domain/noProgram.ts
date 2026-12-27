import { DomainError } from './domainError';

// A food of a Cat that has no Program for it: the spec refuses the whole Ration and names the food.
export class NoProgram extends DomainError {
    readonly foodName: string;

    constructor(foodName: string) {
        super('invalid', `${foodName} has no Program for this Cat.`);
        this.name = 'NoProgram';
        this.foodName = foodName;
    }
}
