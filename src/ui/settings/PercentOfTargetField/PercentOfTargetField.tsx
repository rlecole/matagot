import { useState } from 'react';
import { percentOfTargetIn } from '@/domain/percentOfTargetTyped';
import { TypedInput } from '../TypedInput/TypedInput';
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
    const [isTyping, setIsTyping] = useState(false);

    return (
        <span className={styles.percent}>
            <TypedInput
                labelling={{ 'aria-label': `Percent of target of ${name}` }}
                className={styles.input}
                inputMode="numeric"
                value={percent.toString()}
                readsAsValue={(typed) => isTyping && percentOfTargetIn(typed) !== 'refused'}
                onChange={(text) => {
                    setIsTyping(true);
                    onChange(text);
                }}
                onBlur={() => setIsTyping(false)}
            />
            % of target
        </span>
    );
}
