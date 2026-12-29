import { canFigure } from '@/domain/canFigure';
import type { StepDirection } from '@/domain/stepDirection';
import styles from './CanStepper.module.css';

interface Props {
    // One Wet food's daily quarter-Cans.
    quarterCans: number;
    onStep: (direction: StepDirection) => void;
}

export function CanStepper({ quarterCans, onStep }: Props) {
    return (
        <div className={styles.stepper}>
            <button type="button" className={styles.round} aria-label="Less a day" onClick={() => onStep('down')}>
                −
            </button>
            <span className={styles.figure}>
                <b>{canFigure(quarterCans)}</b> <small className={styles.unit}>a day</small>
            </span>
            <button type="button" className={styles.round} aria-label="More a day" onClick={() => onStep('up')}>
                +
            </button>
        </div>
    );
}
