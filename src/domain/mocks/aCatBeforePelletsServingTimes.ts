import type { CatBeforePelletsServingTimes } from '@/domain/settingsFile/settingsFile';
import type { Cat } from '@/domain/cat/cat';

// The Cat as a file of format 6 holds it: its fields as given, each pellet food at both Meals.
export const aCatBeforePelletsServingTimes = (cat: Cat): CatBeforePelletsServingTimes => ({
    ...cat,
    pellets: cat.pellets.map((pellets) => ({ ...pellets, servingTime: 'both' })),
});
