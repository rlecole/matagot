import { describe, expect, it } from 'vitest';
import { aRationWetFood, aServedRation } from '@/domain/mocks/aServedRation';
import { FoodLeftCatalog } from '@/domain/food/foodLeftCatalog';
import { rationNotice } from './rationNotice';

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
        expect(rationNotice(aServedRation({ pellets: [], wetFoods: [aRationWetFood()] }))).toBeUndefined();
    });
});
