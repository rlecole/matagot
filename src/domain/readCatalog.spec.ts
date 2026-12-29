import { describe, expect, it } from 'vitest';
import { DomainError } from './domainError';
import { readCatalog } from './readCatalog';

describe('readCatalog', () => {
    it('gives the foods of a valid catalog file', () => {
        const guide = { columns: 'activity', rows: [{ lb: 11, low: 50 }] };
        const food = { id: 'digestive-care', name: 'Digestive Care', kind: 'pellets', calorieFigure: 3659, guide };
        const file = { foods: [food] };

        const catalog = readCatalog(file);

        expect(catalog).not.toBeInstanceOf(DomainError);
        expect(catalog).toEqual([expect.objectContaining({ id: 'digestive-care' })]);
    });

    it('gives the typed problem of an invalid catalog file', () => {
        const problem = readCatalog({ foods: 'none' });

        expect(problem).toBeInstanceOf(DomainError);
        expect(problem).toHaveProperty('kind', 'invalid');
    });

    it('lets any other failure through', () => {
        const bug = new Error('not a catalog problem');
        const file = {
            get foods(): never {
                throw bug;
            },
        };

        expect(() => readCatalog(file)).toThrow(bug);
    });
});
