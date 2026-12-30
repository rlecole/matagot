import type { FoodCaloriesShown } from '@/domain/foodCalories';

export const caloriesShownOf = (
    foodsCalories: readonly FoodCaloriesShown[],
    foodId: string,
): FoodCaloriesShown | undefined => foodsCalories.find((food) => food.foodId === foodId);
