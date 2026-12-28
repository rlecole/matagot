import { NoProgram } from './noProgram';
import type { Ration } from './ration';

export type RationNotice = { readonly kind: 'no-program'; readonly foodName: string } | { readonly kind: 'no-food' };

// The Ration notice of a Cat's card, if any.
export const rationNotice = (ration: Ration | NoProgram): RationNotice | undefined => {
    if (ration instanceof NoProgram) {
        return { kind: 'no-program', foodName: ration.foodName };
    }
    return ration.kind === 'no-food' ? { kind: 'no-food' } : undefined;
};
