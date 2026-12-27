import type { Cat } from './cat';
import { foodsOfferedToAdd } from './choicesOffered';
import { foodNameIn, type FoodCatalog } from './foodCatalog';
import type { StepDirection } from './stepDirection';
import { WHOLE_PERCENT } from './wholePercent';

type Pellets = Cat['pellets'];

const STEP = 5;

export const totalOf = (pellets: Pellets): number => pellets.reduce((sum, { share }) => sum + share, 0);

// The last pellet food takes whatever the others leave, so the Shares always add up to 100%.
const lastTakesTheRest = (pellets: Pellets): Pellets => {
    const others = pellets.slice(0, -1);
    const last = pellets.at(-1);
    if (last === undefined) {
        return pellets;
    }
    return [...others, { ...last, share: WHOLE_PERCENT - totalOf(others) }];
};

export const addPellets = (cat: Cat, foodId: string): Cat => {
    const [first, ...others] = cat.pellets;
    const kept = first !== undefined && others.length === 0 ? [{ ...first, share: WHOLE_PERCENT / 2 }] : cat.pellets;
    return { ...cat, pellets: lastTakesTheRest([...kept, { foodId, share: 0 }]) };
};

// A food the Cat may not add (eaten already, with no Program, not Pellets) adds nothing.
export const addOfferedPellets = (cat: Cat, catalog: FoodCatalog, foodId: string): Cat | undefined =>
    foodsOfferedToAdd(cat, catalog, 'pellets').some(({ id }) => id === foodId) ? addPellets(cat, foodId) : undefined;

export const removePellets = (cat: Cat, foodId: string): Cat => ({
    ...cat,
    pellets: lastTakesTheRest(cat.pellets.filter((pellets) => pellets.foodId !== foodId)),
});

// Only the foods before the last have a stepper; a step the last food cannot give up stops at what it has.
export const stepShare = (cat: Cat, foodId: string, direction: StepDirection): Cat => {
    const beforeLast = cat.pellets.slice(0, -1);
    const room = WHOLE_PERCENT - totalOf(beforeLast.filter((pellets) => pellets.foodId !== foodId));
    const onGrid = (share: number): number =>
        direction === 'up' ? (Math.floor(share / STEP) + 1) * STEP : (Math.ceil(share / STEP) - 1) * STEP;
    const stepped = cat.pellets.map((pellets) =>
        pellets.foodId === foodId ? { ...pellets, share: Math.min(room, Math.max(0, onGrid(pellets.share))) } : pellets,
    );
    return { ...cat, pellets: lastTakesTheRest(stepped) };
};

export interface PelletsShown {
    readonly foodId: string;
    readonly name: string;
    readonly share: number;
    // The only pellet food takes the whole 100%, so its Share is not shown.
    readonly shown: 'none' | 'stepper' | 'rest';
}

const shownAt = (index: number, count: number): PelletsShown['shown'] => {
    if (count === 1) {
        return 'none';
    }
    return index === count - 1 ? 'rest' : 'stepper';
};

export const pelletsShown = ({ pellets }: Cat, catalog: FoodCatalog): readonly PelletsShown[] =>
    pellets.map(({ foodId, share }, index) => ({
        foodId,
        name: foodNameIn(catalog, foodId),
        share,
        shown: shownAt(index, pellets.length),
    }));
