import type { ServedRation } from '../ration';
import { aFood } from './aFood';

export const aServedRation = (fields: Partial<ServedRation> = {}): ServedRation => ({
    kind: 'served',
    pellets: [{ food: aFood({ id: 'pellets' }), dailyGrams: 30, morningGrams: 18, eveningGrams: 12 }],
    wetFoods: [
        {
            food: aFood({ id: 'wet-food', kind: 'wet' }),
            dailyQuarterCans: 2,
            morningQuarterCans: 0,
            eveningQuarterCans: 2,
        },
    ],
    ...fields,
});
