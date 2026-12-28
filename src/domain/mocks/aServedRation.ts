import type { RationPellets, RationWetFood, ServedRation } from '../ration';
import { aFood } from './aFood';

export const aRationPellets = (fields: Partial<RationPellets> = {}): RationPellets => ({
    food: aFood({ id: 'pellets' }),
    dailyGrams: 30,
    morningGrams: 18,
    eveningGrams: 12,
    ...fields,
});

export const aRationWetFood = (fields: Partial<RationWetFood> = {}): RationWetFood => ({
    food: aFood({ id: 'wet-food', kind: 'wet' }),
    dailyQuarterCans: 2,
    morningQuarterCans: 0,
    eveningQuarterCans: 2,
    ...fields,
});

export const aServedRation = (fields: Partial<ServedRation> = {}): ServedRation => ({
    kind: 'served',
    pellets: [aRationPellets()],
    wetFoods: [aRationWetFood()],
    ...fields,
});
