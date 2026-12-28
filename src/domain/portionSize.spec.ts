import { describe, expect, it } from 'vitest';
import { aCat } from './mocks/aCat';
import { setPortionSize, stepPortionSize } from './portionSize';

describe('stepPortionSize', () => {
    it('moves the Portion size by 1%, the rest of the Cat unchanged', () => {
        const cat = aCat({ portionSize: 80, morningShare: 60 });

        expect(stepPortionSize(cat, 'up')).toEqual(aCat({ portionSize: 81, morningShare: 60 }));
        expect(stepPortionSize(cat, 'down').portionSize).toBe(79);
    });

    it('never goes below 1%', () => {
        expect(stepPortionSize(aCat({ portionSize: 1 }), 'down').portionSize).toBe(1);
    });

    it('has no upper limit', () => {
        expect(stepPortionSize(aCat({ portionSize: 250 }), 'up').portionSize).toBe(251);
    });
});

describe('setPortionSize', () => {
    it('sets the Portion size, the rest of the Cat unchanged', () => {
        const cat = aCat({ portionSize: 80, morningShare: 60 });

        expect(setPortionSize(cat, 105)).toEqual(aCat({ portionSize: 105, morningShare: 60 }));
    });

    it('never sets it below 1%', () => {
        expect(setPortionSize(aCat({ portionSize: 80 }), 0).portionSize).toBe(1);
    });
});
