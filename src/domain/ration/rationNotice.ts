import { FoodLeftCatalog } from '@/domain/food/foodLeftCatalog';
import type { Ration } from './ration';

export type RationNotice =
    { readonly kind: 'food-left-catalog'; readonly foodName: string } | { readonly kind: 'no-food' };

// The Ration notice of a Cat's card, if any.
export const rationNotice = (ration: Ration | FoodLeftCatalog): RationNotice | undefined => {
    if (ration instanceof FoodLeftCatalog) {
        return { kind: 'food-left-catalog', foodName: ration.foodName };
    }
    return ration.kind === 'no-food' ? { kind: 'no-food' } : undefined;
};
