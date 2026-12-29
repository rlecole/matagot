import { useId } from 'react';
import type { GuideColumnsShown } from '@/domain/guideColumns';
import styles from './ColumnPicker.module.css';

interface Props {
    foodId: string;
    column?: string;
    guideColumns: GuideColumnsShown;
    onChooseColumn: (foodId: string, value: string) => void;
}

// A guide of a single column needs no choice: its food is read in it.
export function ColumnPicker({ foodId, column, guideColumns: { isByActivity, offered }, onChooseColumn }: Props) {
    const columnId = useId();
    if (offered.length < 2) {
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
                {offered.map((offeredColumn) => (
                    <option key={offeredColumn} value={offeredColumn}>
                        {isByActivity ? `${offeredColumn} activity` : offeredColumn}
                    </option>
                ))}
            </select>
        </div>
    );
}
