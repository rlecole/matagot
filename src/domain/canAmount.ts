export const QUARTERS_PER_CAN = 4;

const FRACTIONS = ['', 'a quarter', 'a half', 'three quarters'] as const;

// Below one Can the amount reads as the ticket writes it: half a can, a quarter of a can.
const BELOW_ONE_CAN = ['', 'a quarter of', 'half', 'three quarters of'] as const;

const WHOLE_CANS = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'] as const;

interface CanAmount {
    readonly count: string;
    readonly unit: 'can' | 'cans' | 'a can';
}

// A number of quarter-Cans in words, as the Owner cuts them: whole Cans, then the fraction left over.
export const canAmount = (quarterCans: number): CanAmount => {
    if (quarterCans === 0) {
        return { count: 'no', unit: 'can' };
    }
    const wholeCans = Math.floor(quarterCans / QUARTERS_PER_CAN);
    if (wholeCans === 0) {
        return { count: BELOW_ONE_CAN[quarterCans] ?? '', unit: 'a can' };
    }
    const whole = WHOLE_CANS[wholeCans] ?? String(wholeCans);
    const fraction = FRACTIONS[quarterCans % QUARTERS_PER_CAN] ?? '';
    const count = [whole, fraction].filter((part) => part !== '').join(' and ');
    return { count, unit: quarterCans <= QUARTERS_PER_CAN ? 'can' : 'cans' };
};
