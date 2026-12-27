export const QUARTERS_PER_CAN = 4;

const FRACTIONS = ['', 'a quarter', 'a half', 'three quarters'] as const;

const WHOLE_CANS = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'] as const;

interface CanAmount {
    readonly count: string;
    readonly unit: 'can' | 'cans';
}

// A number of quarter-Cans in words, as the Owner cuts them: whole Cans, then the fraction left over.
export const canAmount = (quarterCans: number): CanAmount => {
    if (quarterCans === 0) {
        return { count: 'no', unit: 'can' };
    }
    const wholeCans = Math.floor(quarterCans / QUARTERS_PER_CAN);
    const whole = WHOLE_CANS[wholeCans] ?? String(wholeCans);
    const fraction = FRACTIONS[quarterCans % QUARTERS_PER_CAN] ?? '';
    const count = [whole, fraction].filter((part) => part !== '').join(' and ');
    return { count, unit: quarterCans <= QUARTERS_PER_CAN ? 'can' : 'cans' };
};
