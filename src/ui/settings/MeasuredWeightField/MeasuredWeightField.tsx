import { useId, useState } from 'react';
import { measuredWeightIn } from '@/domain/measuredWeight';
import styles from './MeasuredWeightField.module.css';

interface Props {
    lb: number | undefined;
    // The look of the screen's other fields.
    inputClassName?: string;
    onChange: (text: string) => void;
}

export function MeasuredWeightField({ lb, inputClassName, onChange }: Props) {
    const id = useId();
    const [typed, setTyped] = useState('');
    // What is typed reads as a weight before it is finished ("10."); once the weight changes elsewhere, or a
    // keystroke is refused, the field shows the weight recorded.
    const shown = measuredWeightIn(typed) === lb ? typed : (lb?.toString() ?? '');

    return (
        <div>
            <label htmlFor={id}>Measured weight</label>
            <span className={styles.weight}>
                <input
                    id={id}
                    className={`${inputClassName ?? ''} ${styles.input}`}
                    type="text"
                    inputMode="decimal"
                    value={shown}
                    onChange={(event) => {
                        setTyped(event.target.value);
                        onChange(event.target.value);
                    }}
                />
                lb
            </span>
        </div>
    );
}
