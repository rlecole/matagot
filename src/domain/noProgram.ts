import { DomainError } from './domainError';

// One food with no Program makes the whole Ration meaningless, so it is refused and the food is named.
export class NoProgram extends DomainError {
    readonly foodName: string;

    constructor(foodName: string) {
        super('invalid', `${foodName} has no Program for this Cat.`);
        this.name = 'NoProgram';
        this.foodName = foodName;
    }
}
