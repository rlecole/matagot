import type { Cat } from '@/domain/cat/cat';

type PelletsFields = Partial<Cat['pellets'][number]>;

export const aPellets = (fields: PelletsFields = {}): Cat['pellets'][number] => ({
    foodId: 'a-pellets',
    dailyGrams: 0,
    servingTime: 'both',
    ...fields,
});

// The fields of a Cat's builder, each pellet food given only by the fields a test cares about.
export type WithPelletsFields<Built extends Pick<Cat, 'pellets'>> = Partial<Omit<Built, 'pellets'>> & {
    readonly pellets?: readonly PelletsFields[];
};

export const pelletsOf = (pellets: readonly PelletsFields[] = []): Cat['pellets'] =>
    pellets.map((fields) => aPellets(fields));
