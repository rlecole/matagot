import { useId } from 'react';
import type { SuggestedCalorieTarget } from '@/domain/calories/calorieSuggestions';
import styles from './CalorieTargetField.module.css';

interface Props {
    // Undefined for a Cat with none.
    calorieTarget: number | undefined;
    suggestion: SuggestedCalorieTarget;
    onChange: (text: string) => void;
    onUseSuggestion: () => void;
}

// The field and its suggestion line are two rows of the group they are in.
export function CalorieTargetField({ calorieTarget, suggestion, onChange, onUseSuggestion }: Props) {
    const id = useId();

    return (
        <>
            <div>
                <label htmlFor={id}>Calorie target</label>
                <span className={styles.target}>
                    <input
                        id={id}
                        className={styles.input}
                        type="text"
                        inputMode="numeric"
                        value={calorieTarget ?? ''}
                        placeholder="Set a target"
                        onChange={(event) => onChange(event.target.value)}
                    />
                    kcal
                </span>
            </div>
            {suggestion.status === 'suggested' && (
                <p role="note" className={styles.suggestion}>
                    <span>
                        Royal Canin suggests {suggestion.kcal} kcal
                        {suggestion.isEstimate && ", an estimate beyond a guide's weights,"} for the Measured weight
                    </span>
                    <button
                        type="button"
                        className={styles.use}
                        aria-label="Use the Suggested calorie target"
                        onClick={onUseSuggestion}
                    >
                        Use
                    </button>
                </p>
            )}
            {suggestion.status === 'unweighed' && (
                <p role="note" className={styles.suggestion}>
                    Add a measured weight for a suggestion
                </p>
            )}
            {suggestion.status === 'no-guide' && (
                <p role="note" className={styles.suggestion}>
                    No suggestion: {suggestion.foodName} has no feeding guide
                </p>
            )}
        </>
    );
}
