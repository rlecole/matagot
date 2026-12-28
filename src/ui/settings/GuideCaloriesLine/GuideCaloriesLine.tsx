import type { GuideCalories } from '@/domain/calorieSuggestions';
import styles from './GuideCaloriesLine.module.css';

interface Props {
    foodId: string;
    guideCalories: readonly GuideCalories[];
}

// Nothing for a food its guide gives no Guide calories for.
export function GuideCaloriesLine({ foodId, guideCalories }: Props) {
    const reading = guideCalories.find((food) => food.foodId === foodId);
    if (reading === undefined) {
        return null;
    }
    return (
        <span className={styles.line}>
            Royal Canin&apos;s guide alone: {reading.kcal} kcal a day
            {reading.isEstimate && ', an estimate beyond its weights'}
        </span>
    );
}
