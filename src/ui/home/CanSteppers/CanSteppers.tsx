import { canFigure } from '@/domain/canFigure';
import type { ServedRation } from '@/domain/ration';
import type { Meal } from '@/domain/servedAt';
import type { StepDirection } from '@/domain/stepDirection';
import { MEALS } from '../meals';
import styles from './CanSteppers.module.css';

interface Props {
    wetFood: ServedRation['wetFoods'][number];
    onStepCans: (foodId: string, meal: Meal, direction: StepDirection) => void;
}

export function CanSteppers({ wetFood, onStepCans }: Props) {
    const { food } = wetFood;
    const quarterCans = { morning: wetFood.morningQuarterCans, evening: wetFood.eveningQuarterCans };

    return (
        <div role="group" aria-label={food.name} className={styles.block}>
            <p className={styles.food}>
                <b className={styles.label}>Wet food</b> {food.name}
            </p>
            <div className={styles.meals}>
                {(['morning', 'evening'] as const).map((meal) => (
                    <div key={meal} role="group" aria-label={MEALS[meal].name} className={styles.stepper}>
                        <span className={styles.icon} aria-hidden="true">
                            {MEALS[meal].icon}
                        </span>
                        <button
                            type="button"
                            className={styles.round}
                            aria-label={`Less in the ${meal}`}
                            onClick={() => onStepCans(food.id, meal, 'down')}
                        >
                            −
                        </button>
                        <b className={styles.figure}>{canFigure(quarterCans[meal])}</b>
                        <button
                            type="button"
                            className={styles.round}
                            aria-label={`More in the ${meal}`}
                            onClick={() => onStepCans(food.id, meal, 'up')}
                        >
                            +
                        </button>
                    </div>
                ))}
            </div>
        </div>
    );
}
