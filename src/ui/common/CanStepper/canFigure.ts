import { QUARTERS_PER_CAN } from '@/domain/food/food';

const FRACTIONS = ['', '¼', '½', '¾'] as const;

// A number of quarter-Cans as a short figure, for a stepper too narrow for words.
export const canFigure = (quarterCans: number): string => {
    const wholeCans = Math.floor(quarterCans / QUARTERS_PER_CAN);
    const fraction = FRACTIONS[quarterCans % QUARTERS_PER_CAN] ?? '';
    return `${wholeCans === 0 && fraction !== '' ? '' : wholeCans}${fraction}`;
};
