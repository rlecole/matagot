import type { Cat } from './cat';

const WHOLE = 100;

const partLabel = (part: number): string => {
    if (part === 0) {
        return 'none';
    }
    return part === WHOLE ? 'all' : `${part}%`;
};

// The labels at both ends of the Morning share slider: what each Meal gets of the Pellets.
export const morningShareEnds = ({ morningShare }: Cat): { morning: string; evening: string } => ({
    morning: partLabel(morningShare),
    evening: partLabel(WHOLE - morningShare),
});
