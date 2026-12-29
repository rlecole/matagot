import { useState } from 'react';
import { percentOfTargetIn } from '@/domain/percentOfTargetTyped';
import styles from './PercentOfTargetField.module.css';

interface Props {
    // The pellet food's name, shown beside the field already.
    name: string;
    // The percent the food's daily grams give.
    percent: number;
    onChange: (text: string) => void;
}

// What the Owner types stays while they are in the field, so a percent typed is not replaced as they type; once the
// field is left, or a keystroke is refused, it shows the percent the rounded grams give.
export function PercentOfTargetField({ name, percent, onChange }: Props) {
    // Undefined once the field is left.
    const [typed, setTyped] = useState<string | undefined>(undefined);

    return (
        <span className={styles.percent}>
            <input
                aria-label={`Percent of target of ${name}`}
                className={styles.input}
                type="text"
                inputMode="numeric"
                value={typed !== undefined && percentOfTargetIn(typed) !== 'refused' ? typed : percent.toString()}
                onChange={(event) => {
                    setTyped(event.target.value);
                    onChange(event.target.value);
                }}
                onBlur={() => setTyped(undefined)}
            />
            % of target
        </span>
    );
}
