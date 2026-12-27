import { describe, expect, it } from 'vitest';
import type { Cat } from './cat';
import { aCat } from './mocks/aCat';
import { addPellets } from './shares';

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
