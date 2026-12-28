import { describe, expect, it } from 'vitest';
import { DomainError } from './domainError';
import { aCat } from './mocks/aCat';
import { aFood } from './mocks/aFood';
import { aWetFood } from './mocks/aWetFood';
import { readRation } from './readRation';

const PELLETS = aFood({ id: 'pellets', name: 'Some Pellets' });

describe('readRation', () => {
    it("gives the Cat's Ration when every food is in the Food catalog", () => {
        const cat = aCat({ pellets: [{ foodId: 'pellets', dailyGrams: 50 }] });

        expect(readRation(cat, [PELLETS])).toMatchObject({ kind: 'served', pellets: [{ dailyGrams: 50 }] });
    });

    it('gives the problem, naming a food missing from the Food catalog by its identifier', () => {
        const cat = aCat({ wetFoods: [aWetFood({ foodId: 'gone', dailyQuarterCans: 1 })] });

        const problem = readRation(cat, [PELLETS]);

        expect(problem).toBeInstanceOf(DomainError);
        expect(problem).toHaveProperty('foodName', 'gone');
    });

    it('names a food listed under the wrong kind by its name', () => {
        const cat = aCat({ wetFoods: [aWetFood({ foodId: 'pellets', dailyQuarterCans: 1 })] });

        expect(readRation(cat, [PELLETS])).toHaveProperty('foodName', 'Some Pellets');
    });

    it('lets any other failure through', () => {
        const bug = new Error('not a Ration problem');
        const broken = Object.defineProperty(aFood({ id: 'pellets' }), 'kind', {
            get: (): never => {
                throw bug;
            },
        });
        const cat = aCat({ pellets: [{ foodId: 'pellets', dailyGrams: 50 }] });

        expect(() => readRation(cat, [broken])).toThrow(bug);
    });
});
