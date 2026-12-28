import { describe, expect, it } from 'vitest';
import { DomainError } from './domainError';
import { aCat } from './mocks/aCat';
import { aFood } from './mocks/aFood';
import { readRation } from './readRation';

const PELLETS = aFood({ id: 'pellets', name: 'Some Pellets' });

describe('readRation', () => {
    it("gives the Cat's Ration when every food has a Program", () => {
        const cat = aCat({ pellets: [{ foodId: 'pellets', dailyGrams: 50 }] });

        expect(readRation(cat, [PELLETS])).toMatchObject({ kind: 'served', pellets: [{ dailyGrams: 50 }] });
    });

    it('gives the problem, with the name of the food, when a food has no Program', () => {
        const cat = aCat({ referenceWeightLb: 13, pellets: [{ foodId: 'pellets', dailyGrams: 50 }] });

        const problem = readRation(cat, [PELLETS]);

        expect(problem).toBeInstanceOf(DomainError);
        expect(problem).toHaveProperty('foodName', 'Some Pellets');
    });

    it('names a food missing from the Food catalog by its identifier', () => {
        const cat = aCat({ wetFoods: [{ foodId: 'gone', morningQuarterCans: 0, eveningQuarterCans: 1 }] });

        expect(readRation(cat, [PELLETS])).toHaveProperty('foodName', 'gone');
    });

    it('names a food listed under the wrong kind by its name', () => {
        const cat = aCat({ wetFoods: [{ foodId: 'pellets', morningQuarterCans: 0, eveningQuarterCans: 1 }] });

        expect(readRation(cat, [PELLETS])).toHaveProperty('foodName', 'Some Pellets');
    });

    it('lets any other failure through', () => {
        const bug = new Error('not a Ration problem');
        const broken = Object.defineProperty(aFood({ id: 'pellets' }), 'guide', {
            get: (): never => {
                throw bug;
            },
        });
        const cat = aCat({ pellets: [{ foodId: 'pellets', dailyGrams: 50 }] });

        expect(() => readRation(cat, [broken])).toThrow(bug);
    });
});
