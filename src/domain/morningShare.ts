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

export const MORNING_SHARE_STEP = 5;

// A Morning share is a whole percentage from 0 to 100, in steps of 5%; any other text is none.
export const morningShareOf = (value: string): number | undefined => {
    const share = Number(value);
    return /^\d+$/.test(value) && share <= WHOLE && share % MORNING_SHARE_STEP === 0 ? share : undefined;
};
