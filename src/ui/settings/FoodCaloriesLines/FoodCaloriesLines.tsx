import type { GuideCalories } from '@/domain/calories/calorieSuggestions';
import type { FoodCaloriesShown } from '@/domain/calories/foodCalories';
import { caloriesShownOf } from '../caloriesShownOf';
import styles from './FoodCaloriesLines.module.css';

interface Props {
    foodId: string;
    foodsCalories: readonly FoodCaloriesShown[];
    guideCalories: readonly GuideCalories[];
    // A pellet food's percent of the Calorie target sits in its own field, and not on the line.
    hasPercentField?: boolean;
}

// A food's calories for the day with its percent of the Calorie target, then its Guide calories, each on its own line
// when the food has it.
export function FoodCaloriesLines({ foodId, foodsCalories, guideCalories, hasPercentField = false }: Props) {
    const figure = caloriesShownOf(foodsCalories, foodId);
    const reading = guideCalories.find((food) => food.foodId === foodId);
    return (
        <>
            {figure && (
                <span className={styles.line}>
                    {figure.kcal} kcal a day
                    {!hasPercentField &&
                        figure.percentOfTarget !== undefined &&
                        ` · ${figure.percentOfTarget}% of target`}
                </span>
            )}
            {reading && (
                <span className={styles.guide}>
                    Royal Canin&apos;s guide alone: {reading.kcal} kcal a day
                    {reading.isEstimate && ', an estimate beyond its weights'}
                </span>
            )}
        </>
    );
}
