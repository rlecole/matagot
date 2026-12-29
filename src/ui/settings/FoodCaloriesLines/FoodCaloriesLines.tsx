import type { GuideCalories } from '@/domain/calorieSuggestions';
import type { FoodCalories } from '@/domain/foodCalories';
import styles from './FoodCaloriesLines.module.css';

interface Props {
    foodId: string;
    foodsCalories: readonly FoodCalories[];
    guideCalories: readonly GuideCalories[];
}

// A food's calories for the day, then its Guide calories, each on its own line when the food has it.
export function FoodCaloriesLines({ foodId, foodsCalories, guideCalories }: Props) {
    const figure = foodsCalories.find((food) => food.foodId === foodId);
    const reading = guideCalories.find((food) => food.foodId === foodId);
    return (
        <>
            {figure && <span className={styles.line}>{figure.kcal} kcal a day</span>}
            {reading && (
                <span className={styles.guide}>
                    Royal Canin&apos;s guide alone: {reading.kcal} kcal a day
                    {reading.isEstimate && ', an estimate beyond its weights'}
                </span>
            )}
        </>
    );
}
