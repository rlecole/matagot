import { aWetFood } from '@/domain/mocks/aWetFood';
import type { WetFoodShown } from '../foodsShown';

export const aWetFoodShown = (fields: Partial<WetFoodShown> = {}): WetFoodShown => ({
    ...aWetFood(),
    name: 'A wet food',
    columnChoices: [],
    ...fields,
});
