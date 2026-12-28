import { describe, expect, it } from 'vitest';
import { aServedRation } from './mocks/aServedRation';
import { aFood } from './mocks/aFood';
import { FoodLeftCatalog } from './foodLeftCatalog';
import { rationNotice } from './rationNotice';

const WET_FOOD = aFood({ id: 'wet-food', kind: 'wet' });
const twoQuarterCans = [{ food: WET_FOOD, dailyQuarterCans: 2, morningQuarterCans: 1, eveningQuarterCans: 1 }];

describe('rationNotice', () => {
    it('names the food when the Ration is refused for it', () => {
        expect(rationNotice(new FoodLeftCatalog('Some Pellets'))).toEqual({
            kind: 'food-left-catalog',
            foodName: 'Some Pellets',
        });
    });

    it('says no food is chosen for a Cat with no food', () => {
        expect(rationNotice({ kind: 'no-food' })).toEqual({ kind: 'no-food' });
    });

    it('says nothing for a day with Pellets', () => {
        expect(rationNotice(aServedRation())).toBeUndefined();
    });

    it('says nothing for a Cat with no Pellets', () => {
        expect(rationNotice(aServedRation({ pellets: [], wetFoods: twoQuarterCans }))).toBeUndefined();
    });
});
