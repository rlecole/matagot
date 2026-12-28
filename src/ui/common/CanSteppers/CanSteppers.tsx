import { canFigure } from '@/domain/canFigure';
import { QUARTER_CANS_FIELD } from '@/domain/cans';
import type { Cat } from '@/domain/cat';
import { type Meal, MEALS_OF_THE_DAY } from '@/domain/servedAt';
import type { StepDirection } from '@/domain/stepDirection';
import { MEALS } from '../meals';
import styles from './CanSteppers.module.css';

interface Props {
    quarterCans: Pick<Cat['wetFoods'][number], 'morningQuarterCans' | 'eveningQuarterCans'>;
    onStep: (meal: Meal, direction: StepDirection) => void;
}

export function CanSteppers({ quarterCans, onStep }: Props) {
    return (
        <div className={styles.meals}>
            {MEALS_OF_THE_DAY.map((meal) => (
                <div key={meal} role="group" aria-label={MEALS[meal].name} className={styles.stepper}>
                    <span className={styles.icon} aria-hidden="true">
                        {MEALS[meal].icon}
                    </span>
                    <button
                        type="button"
                        className={styles.round}
                        aria-label={`Less in the ${meal}`}
                        onClick={() => onStep(meal, 'down')}
                    >
                        −
                    </button>
                    <b className={styles.figure}>{canFigure(quarterCans[QUARTER_CANS_FIELD[meal]])}</b>
                    <button
                        type="button"
                        className={styles.round}
                        aria-label={`More in the ${meal}`}
                        onClick={() => onStep(meal, 'up')}
                    >
                        +
                    </button>
                </div>
            ))}
        </div>
    );
}
