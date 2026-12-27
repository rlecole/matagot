import { NoProgram } from './noProgram';
import type { NearestCanCount, Ration } from './ration';

interface NoticedNearestCanCount extends NearestCanCount {
    readonly isWhatIsSet: boolean;
}

export type RationNotice =
    | { readonly kind: 'no-program'; readonly foodName: string }
    | { readonly kind: 'no-food' }
    | { readonly kind: 'over-target'; readonly dayPercentage: number }
    | {
          readonly kind: 'no-pellets';
          readonly dayPercentage: number;
          readonly nearestCanCount?: NoticedNearestCanCount;
      };

// The Ration notice of a Cat's card, if any. A Cat with no Pellets gets the no-Pellets line even Over
// target: that line already sets the Day's percentage against the Portion size.
export const rationNotice = (ration: Ration | NoProgram): RationNotice | undefined => {
    if (ration instanceof NoProgram) {
        return { kind: 'no-program', foodName: ration.foodName };
    }
    if (ration.kind === 'no-food') {
        return { kind: 'no-food' };
    }
    const { dayPercentage, nearestCanCount } = ration;
    if (ration.pellets.length === 0) {
        const quarterCansSet = ration.wetFoods.reduce(
            (sum, { morningQuarterCans, eveningQuarterCans }) => sum + morningQuarterCans + eveningQuarterCans,
            0,
        );
        return {
            kind: 'no-pellets',
            dayPercentage,
            ...(nearestCanCount && {
                nearestCanCount: { ...nearestCanCount, isWhatIsSet: nearestCanCount.quarterCans === quarterCansSet },
            }),
        };
    }
    return ration.isOverTarget ? { kind: 'over-target', dayPercentage } : undefined;
};
