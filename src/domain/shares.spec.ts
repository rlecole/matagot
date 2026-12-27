import { describe, expect, it } from 'vitest';
import type { Cat } from './cat';
import { aCat } from './mocks/aCat';
import { addPellets, removePellets } from './shares';

const eating = (...shares: number[]): Cat =>
    aCat({ pellets: shares.map((share, index) => ({ foodId: `pellets-${index + 1}`, share })) });

const sharesOf = (cat: Cat): readonly number[] => cat.pellets.map(({ share }) => share);

describe('addPellets', () => {
    it('gives a first pellet food the whole 100%', () => {
        expect(addPellets(eating(), 'added').pellets).toEqual([{ foodId: 'added', share: 100 }]);
    });

    it('splits a second pellet food 50% and 50% with the first', () => {
        expect(sharesOf(addPellets(eating(100), 'added'))).toEqual([50, 50]);
    });

    it('gives a third pellet food the rest, the other Shares unchanged', () => {
        expect(sharesOf(addPellets(eating(70, 30), 'added'))).toEqual([70, 30, 0]);
    });
});

describe('removePellets', () => {
    it('gives the rest to the last pellet food left', () => {
        expect(removePellets(eating(50, 30, 20), 'pellets-1').pellets).toEqual([
            { foodId: 'pellets-2', share: 30 },
            { foodId: 'pellets-3', share: 70 },
        ]);
        expect(sharesOf(removePellets(eating(60, 30, 10), 'pellets-3'))).toEqual([60, 40]);
    });

    it('gives the whole 100% to the only pellet food left', () => {
        expect(sharesOf(removePellets(eating(30, 70), 'pellets-2'))).toEqual([100]);
    });

    it('keeps the Morning share when the last pellet food is removed', () => {
        const cat = aCat({ morningShare: 35, pellets: [{ foodId: 'pellets-1', share: 100 }] });
        expect(removePellets(cat, 'pellets-1')).toMatchObject({ pellets: [], morningShare: 35 });
    });
});
