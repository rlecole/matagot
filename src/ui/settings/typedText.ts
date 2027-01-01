import { isCalorieTarget } from '@/domain/calories/calorieTarget';
import { isMeasuredWeight } from '@/domain/cat/measuredWeight';
import { MORNING_SHARE_STEP } from '@/domain/ration/morningShare';
import { WHOLE_PERCENT } from '@/domain/wholePercent';

const DIGITS = /^\d+$/;

// Digits only: no sign, no decimal mark, no space.
const wholeNumberIn = (text: string): number | undefined => (DIGITS.test(text) ? Number(text) : undefined);

// The text of a field that may be left empty: undefined when it is, 'refused' when the text does not read as a
// value.
const clearableFieldIn = <Value>(
    text: string,
    read: (trimmed: string) => Value | undefined,
): Value | undefined | 'refused' => {
    const trimmed = text.trim();
    return trimmed === '' ? undefined : (read(trimmed) ?? 'refused');
};

// Lb with at most one decimal; a decimal mark with no decimal yet is what the Owner types on the way to one. The
// mark is a point or a comma, as a phone keypad may offer only the comma.
const ONE_DECIMAL = /^\d+([.,]\d?)?$/;

// Undefined when the field is cleared.
export const measuredWeightIn = (text: string): number | undefined | 'refused' =>
    clearableFieldIn(text, (trimmed) => {
        const lb = Number(trimmed.replace(',', '.'));
        return ONE_DECIMAL.test(trimmed) && isMeasuredWeight(lb) ? lb : undefined;
    });

// Undefined when the field is cleared.
export const calorieTargetIn = (text: string): number | undefined | 'refused' =>
    clearableFieldIn(text, (trimmed) => {
        const kcal = wholeNumberIn(trimmed);
        return kcal !== undefined && isCalorieTarget(kcal) ? kcal : undefined;
    });

// Whole grams. An empty field reads as 0 g, so the Owner can clear it to type another number.
export const dailyGramsIn = (text: string): number | 'refused' => clearableFieldIn(text, wholeNumberIn) ?? 0;

// Read as the daily grams field reads, so it is refused the same way: a cleared field is 0%.
export const percentOfTargetIn = (text: string): number | 'refused' => dailyGramsIn(text);

// A Morning share is a whole percentage from 0 to 100, in steps of 5%; any other text is refused.
export const morningShareIn = (value: string): number | 'refused' => {
    const share = wholeNumberIn(value);
    return share !== undefined && share <= WHOLE_PERCENT && share % MORNING_SHARE_STEP === 0 ? share : 'refused';
};
