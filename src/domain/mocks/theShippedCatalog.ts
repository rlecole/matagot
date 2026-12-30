import { expect } from 'vitest';
import { DomainError } from '../domainError';
import { parseFoodCatalog, type FoodCatalog } from '../foodCatalog';
import shippedCatalog from '../foodCatalogFile.json';

export const theShippedCatalog = (): FoodCatalog => {
    const catalog = parseFoodCatalog(shippedCatalog);
    if (catalog instanceof DomainError) {
        return expect.unreachable(catalog.message);
    }
    return catalog;
};
