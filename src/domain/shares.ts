import type { Cat } from './cat';

type Pellets = Cat['pellets'];

const WHOLE = 100;

// The last pellet food takes whatever the others leave, so the Shares always add up to 100%.
const lastTakesTheRest = (pellets: Pellets): Pellets => {
    const others = pellets.slice(0, -1);
    const last = pellets.at(-1);
    if (last === undefined) {
        return pellets;
    }
    const taken = others.reduce((sum, { share }) => sum + share, 0);
    return [...others, { ...last, share: WHOLE - taken }];
};

export const addPellets = (cat: Cat, foodId: string): Cat => {
    const [first, ...others] = cat.pellets;
    const kept = first !== undefined && others.length === 0 ? [{ ...first, share: WHOLE / 2 }] : cat.pellets;
    return { ...cat, pellets: lastTakesTheRest([...kept, { foodId, share: 0 }]) };
};

export const removePellets = (cat: Cat, foodId: string): Cat => ({
    ...cat,
    pellets: lastTakesTheRest(cat.pellets.filter((pellets) => pellets.foodId !== foodId)),
});
