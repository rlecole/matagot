import { describe, expect, it } from 'vitest';
import type { Cat } from './cat';
import { aCat } from './mocks/aCat';
import { aFood } from './mocks/aFood';
import { addOfferedPellets, addPellets, pelletsShown, removePellets, stepShare } from './shares';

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

describe('addOfferedPellets', () => {
    const CATALOG = [
        aFood({ id: 'pellets-1' }),
        aFood({ id: 'offered' }),
        aFood({ id: 'heavier', guide: { columns: 'activity', rows: [{ lb: 13, grams: { low: 60 } }] } }),
        aFood({ id: 'wet', kind: 'wet' }),
    ];

    it('adds a pellet food offered to the Cat', () => {
        expect(addOfferedPellets(eating(100), CATALOG, 'offered')?.pellets).toEqual([
            { foodId: 'pellets-1', share: 50 },
            { foodId: 'offered', share: 50 },
        ]);
    });

    it('adds nothing for a food not offered: eaten already, with no Program, a Wet food or unknown', () => {
        for (const foodId of ['pellets-1', 'heavier', 'wet', 'gone']) {
            expect(addOfferedPellets(eating(100), CATALOG, foodId)).toBeUndefined();
        }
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

describe('stepShare', () => {
    it('moves a Share by 5%, the last pellet food taking the rest', () => {
        expect(sharesOf(stepShare(eating(50, 30, 20), 'pellets-1', 'up'))).toEqual([55, 30, 15]);
        expect(sharesOf(stepShare(eating(50, 30, 20), 'pellets-2', 'down'))).toEqual([50, 25, 25]);
    });

    it('lands a Share off the 5% grid on the next step of it', () => {
        expect(sharesOf(stepShare(eating(33, 67), 'pellets-1', 'up'))).toEqual([35, 65]);
        expect(sharesOf(stepShare(eating(33, 67), 'pellets-1', 'down'))).toEqual([30, 70]);
    });

    it('never takes a Share below 0% or the last pellet food below 0%', () => {
        expect(sharesOf(stepShare(eating(0, 100), 'pellets-1', 'down'))).toEqual([0, 100]);
        expect(sharesOf(stepShare(eating(30, 30, 40, 0), 'pellets-3', 'up'))).toEqual([30, 30, 40, 0]);
    });

    it('leaves the last pellet food to take the rest', () => {
        expect(sharesOf(stepShare(eating(50, 50), 'pellets-2', 'up'))).toEqual([50, 50]);
    });
});

describe('pelletsShown', () => {
    const CATALOG = [aFood({ id: 'pellets-1', name: 'Pellets 1' }), aFood({ id: 'pellets-2', name: 'Pellets 2' })];

    it('shows no Share for the only pellet food, which takes the whole 100%', () => {
        expect(pelletsShown(eating(100), CATALOG)).toEqual([
            { foodId: 'pellets-1', name: 'Pellets 1', share: 100, shown: 'none' },
        ]);
    });

    it('gives each pellet food a stepper but the last, which shows the rest it takes', () => {
        expect(pelletsShown(eating(50, 30, 20), CATALOG)).toEqual([
            { foodId: 'pellets-1', name: 'Pellets 1', share: 50, shown: 'stepper' },
            { foodId: 'pellets-2', name: 'Pellets 2', share: 30, shown: 'stepper' },
            { foodId: 'pellets-3', name: 'pellets-3', share: 20, shown: 'rest' },
        ]);
    });

    it('shows nothing for a Cat with no Pellets', () => {
        expect(pelletsShown(eating(), CATALOG)).toEqual([]);
    });
});
