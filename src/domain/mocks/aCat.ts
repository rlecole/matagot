import type { Cat } from '@/domain/cat/cat';
import { pelletsOf, type WithPelletsFields } from './aPellets';

export const aCat = ({ pellets, ...fields }: WithPelletsFields<Cat> = {}): Cat => ({
    id: 'cat-a',
    name: 'Cat A',
    morningShare: 50,
    wetFoods: [],
    ...fields,
    pellets: pelletsOf(pellets),
});
