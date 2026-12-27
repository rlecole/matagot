import { describe, expect, it } from 'vitest';
import { DomainError } from '@/domain/domainError';
import { parseFoodCatalog } from '@/domain/foodCatalog';
import shippedCatalog from '@/domain/foodCatalogFile.json';
import { readCatalog } from './readCatalog';

describe('readCatalog', () => {
    it('gives the foods of a valid catalog file', () => {
        expect(readCatalog(shippedCatalog)).toEqual(parseFoodCatalog(shippedCatalog));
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
