import { useState } from 'react';
import { dailyGramsIn } from '@/domain/pellets';
import styles from './DailyGramsField.module.css';

interface Props {
    // The pellet food's name, shown beside the field already.
    name: string;
    grams: number;
    onChange: (text: string) => void;
}

export function DailyGramsField({ name, grams, onChange }: Props) {
    const [typed, setTyped] = useState(grams.toString());
    // A field cleared reads as 0 g and stays empty while the Owner types; once the grams change elsewhere, or a
    // keystroke is refused, the field shows the grams set.
    const shown = dailyGramsIn(typed) === grams ? typed : grams.toString();

    return (
        <span className={styles.grams}>
            <input
                aria-label={`Daily grams of ${name}`}
                className={styles.input}
                type="text"
                inputMode="numeric"
                value={shown}
                onChange={(event) => {
                    setTyped(event.target.value);
                    onChange(event.target.value);
                }}
            />
            g
        </span>
    );
}
