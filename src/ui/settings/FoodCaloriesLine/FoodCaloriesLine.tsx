import type { FoodDayCalories } from '@/domain/foodCalories';
import styles from './FoodCaloriesLine.module.css';

interface Props {
    foodId: string;
    foodsCalories: readonly FoodDayCalories[];
}

export function FoodCaloriesLine({ foodId, foodsCalories }: Props) {
    const figure = foodsCalories.find((food) => food.foodId === foodId);
    if (figure === undefined) {
        return null;
    }
    return <span className={styles.line}>{figure.kcal} kcal a day</span>;
}
