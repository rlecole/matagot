import type { StepDirection } from '@/domain/stepDirection';
import styles from './Stepper.module.css';

interface Props {
    label: string;
    value: string;
    lowerLabel: string;
    raiseLabel: string;
    describedBy?: string;
    onStep: (direction: StepDirection) => void;
}

export function Stepper({ label, value, lowerLabel, raiseLabel, describedBy, onStep }: Props) {
    return (
        <span role="group" aria-label={label} aria-describedby={describedBy} className={styles.stepper}>
            <button type="button" className={styles.round} aria-label={lowerLabel} onClick={() => onStep('down')}>
                −
            </button>
            <output className={styles.value}>{value}</output>
            <button type="button" className={styles.round} aria-label={raiseLabel} onClick={() => onStep('up')}>
                +
            </button>
        </span>
    );
}
