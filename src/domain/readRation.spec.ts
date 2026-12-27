import { describe, expect, it } from 'vitest';
import { DomainError } from './domainError';
import { aCat } from './mocks/aCat';
import { aFood } from './mocks/aFood';
import { readRation } from './readRation';

const PELLETS = aFood({ id: 'pellets', name: 'Some Pellets' });

describe('readRation', () => {
    it("gives the Cat's Ration when every food has a Program", () => {
        const cat = aCat({ pellets: [{ foodId: 'pellets', share: 100 }] });

        expect(readRation(cat, [PELLETS])).toMatchObject({ kind: 'served', pellets: [{ dailyGrams: 50 }] });
    });

    it('gives the problem, naming the food, when a food has no Program', () => {
        const cat = aCat({ referenceWeightLb: 13, pellets: [{ foodId: 'pellets', share: 100 }] });

        const problem = readRation(cat, [PELLETS]);

        expect(problem).toBeInstanceOf(DomainError);
        expect(String(problem)).toMatch(/Some Pellets/);
    });

    it('lets any other failure through', () => {
        const bug = new Error('not a Ration problem');
        const broken = Object.defineProperty(aFood({ id: 'pellets' }), 'guide', {
            get: (): never => {
                throw bug;
            },
        });
        const cat = aCat({ pellets: [{ foodId: 'pellets', share: 100 }] });

        expect(() => readRation(cat, [broken])).toThrow(bug);
    });
});
