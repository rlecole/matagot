import { useId } from 'react';
import type { ColumnChoice } from '@/domain/guideColumns';
import styles from './ColumnPicker.module.css';

interface Props {
    foodId: string;
    column?: string;
    choices: readonly ColumnChoice[];
    onChooseColumn: (foodId: string, value: string) => void;
}

export function ColumnPicker({ foodId, column, choices, onChooseColumn }: Props) {
    const columnId = useId();
    if (choices.length === 0) {
        return null;
    }
    return (
        <div className={styles.column}>
            <label htmlFor={columnId} className={styles.sub}>
                Guide column
            </label>
            <select
                id={columnId}
                className={styles.field}
                value={column}
                onChange={(event) => onChooseColumn(foodId, event.target.value)}
            >
                {choices.map((choice) => (
                    <option key={choice.column} value={choice.column}>
                        {choice.label}
                    </option>
                ))}
            </select>
        </div>
    );
}
