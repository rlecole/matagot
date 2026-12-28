import { dailyGramsIn } from '@/domain/pellets';
import { TypedInput } from '../TypedInput/TypedInput';
import styles from './DailyGramsField.module.css';

interface Props {
    // The pellet food's name, shown beside the field already.
    name: string;
    grams: number;
    onChange: (text: string) => void;
}

// A field cleared reads as 0 g and stays empty while the Owner types.
export function DailyGramsField({ name, grams, onChange }: Props) {
    return (
        <span className={styles.grams}>
            <TypedInput
                ariaLabel={`Daily grams of ${name}`}
                className={styles.input}
                inputMode="numeric"
                value={grams.toString()}
                isReadAsValue={(typed) => dailyGramsIn(typed) === grams}
                onChange={onChange}
            />
            g
        </span>
    );
}
