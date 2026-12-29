import { useId } from 'react';
import styles from './FoodSelect.module.css';

interface Props {
    label: string;
    value?: string;
    options: readonly { readonly value: string; readonly label: string }[];
    onChange: (value: string) => void;
}

// A labelled list on a food's line, under its name.
export function FoodSelect({ label, value, options, onChange }: Props) {
    const selectId = useId();
    return (
        <div className={styles.column}>
            <label htmlFor={selectId} className={styles.sub}>
                {label}
            </label>
            <select
                id={selectId}
                className={styles.field}
                value={value}
                onChange={(event) => onChange(event.target.value)}
            >
                {options.map((option) => (
                    <option key={option.value} value={option.value}>
                        {option.label}
                    </option>
                ))}
            </select>
        </div>
    );
}
