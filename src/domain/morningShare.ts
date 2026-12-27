import type { Cat } from './cat';

const WHOLE = 100;

const partLabel = (part: number): string => {
    if (part === 0) {
        return 'none';
    }
    return part === WHOLE ? 'all' : `${part}%`;
};

// The labels at both ends of the Morning share slider: what each Meal gets of the Pellets.
export interface MorningShareEnds {
    readonly morning: string;
    readonly evening: string;
}

export const morningShareEnds = ({ morningShare }: Cat): MorningShareEnds => ({
    morning: partLabel(morningShare),
    evening: partLabel(WHOLE - morningShare),
});

const STEP = 5;

// The slider gives its value as text; only a whole percentage on its 5% grid is a Morning share.
export const morningShareOf = (value: string): number | undefined => {
    const share = Number(value);
    return /^\d+$/.test(value) && share <= WHOLE && share % STEP === 0 ? share : undefined;
};
