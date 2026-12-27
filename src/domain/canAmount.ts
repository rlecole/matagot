export const QUARTERS_PER_CAN = 4;

const FRACTIONS = ['', '¼', '½', '¾'] as const;

interface CanAmount {
    readonly count: string;
    readonly unit: 'can' | 'cans';
}

// A number of quarter-Cans as the Owner cuts them: whole Cans, then the fraction left over.
export const canAmount = (quarterCans: number): CanAmount => {
    const wholeCans = Math.floor(quarterCans / QUARTERS_PER_CAN);
    const fraction = FRACTIONS[quarterCans % QUARTERS_PER_CAN] ?? '';
    const count = [wholeCans > 0 || fraction === '' ? String(wholeCans) : '', fraction].filter(Boolean).join(' ');
    return { count, unit: quarterCans > 0 && quarterCans <= QUARTERS_PER_CAN ? 'can' : 'cans' };
};
