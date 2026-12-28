import type { Cat } from './cat';
import { foodsOfferedToAdd } from './choicesOffered';
import { foodNameIn, type FoodCatalog } from './foodCatalog';

const WHOLE_GRAMS = /^\d+$/;

// An empty field reads as 0 g, so the Owner can clear it to type another number.
export const dailyGramsIn = (text: string): number | 'refused' => {
    const trimmed = text.trim();
    if (trimmed === '') {
        return 0;
    }
    return WHOLE_GRAMS.test(trimmed) ? Number(trimmed) : 'refused';
};

// Undefined when the grams typed are refused: the Cat stays as it is.
export const changeDailyGrams = (cat: Cat, foodId: string, text: string): Cat | undefined => {
    const dailyGrams = dailyGramsIn(text);
    if (dailyGrams === 'refused') {
        return undefined;
    }
    return {
        ...cat,
        pellets: cat.pellets.map((pellets) => (pellets.foodId === foodId ? { ...pellets, dailyGrams } : pellets)),
    };
};

// A food the Cat may not add (eaten already, with no Program, not Pellets) adds nothing.
export const addOfferedPellets = (cat: Cat, catalog: FoodCatalog, foodId: string): Cat | undefined =>
    foodsOfferedToAdd(cat, catalog, 'pellets').some(({ id }) => id === foodId)
        ? { ...cat, pellets: [...cat.pellets, { foodId, dailyGrams: 0 }] }
        : undefined;

export const removePellets = (cat: Cat, foodId: string): Cat => ({
    ...cat,
    pellets: cat.pellets.filter((pellets) => pellets.foodId !== foodId),
});

export interface PelletsShown {
    readonly foodId: string;
    readonly name: string;
    readonly dailyGrams: number;
}

export const pelletsShown = ({ pellets }: Cat, catalog: FoodCatalog): readonly PelletsShown[] =>
    pellets.map(({ foodId, dailyGrams }) => ({ foodId, name: foodNameIn(catalog, foodId), dailyGrams }));
