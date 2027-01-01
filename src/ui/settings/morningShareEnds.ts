import type { Cat } from '@/domain/cat/cat';
import { WHOLE_PERCENT } from '@/domain/wholePercent';

const partLabel = (part: number): string => {
    if (part === 0) {
        return 'none';
    }
    return part === WHOLE_PERCENT ? 'all' : `${part}%`;
};

// The labels at both ends of the Morning share slider: what each Meal gets of the Day's calories.
export interface MorningShareEnds {
    readonly morning: string;
    readonly evening: string;
}

export const morningShareEnds = ({ morningShare }: Cat): MorningShareEnds => ({
    morning: partLabel(morningShare),
    evening: partLabel(WHOLE_PERCENT - morningShare),
});
