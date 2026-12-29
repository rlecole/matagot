import type { WetFoodShown } from '../wetFoods';
import { aWetFood } from './aWetFood';

export const aWetFoodShown = (fields: Partial<WetFoodShown> = {}): WetFoodShown => ({
    ...aWetFood(),
    name: 'A wet food',
    guideColumns: { isByActivity: false, offered: [] },
    ...fields,
});
