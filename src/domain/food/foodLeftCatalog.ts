import { DomainError } from '@/domain/domainError';

// One food the Food catalog no longer holds, or holds as the other kind, leaves no Ration to trust, so the whole
// Ration is refused and the food is named.
export class FoodLeftCatalog extends DomainError {
    readonly foodName: string;

    constructor(foodName: string) {
        super('invalid', `${foodName} has left the Food catalog.`);
        this.name = 'FoodLeftCatalog';
        this.foodName = foodName;
    }
}
