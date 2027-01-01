import { describe, expect, it } from 'vitest';
import { DomainError } from '@/domain/domainError';
import { FoodLeftCatalog } from './foodLeftCatalog';

describe('FoodLeftCatalog', () => {
    it('refuses the Ration as invalid, naming the food', () => {
        const refusal = new FoodLeftCatalog('Digestive Care');

        expect(refusal).toBeInstanceOf(DomainError);
        expect(refusal).toMatchObject({ kind: 'invalid', foodName: 'Digestive Care' });
        expect(String(refusal)).toMatch(/Digestive Care/);
    });
});
