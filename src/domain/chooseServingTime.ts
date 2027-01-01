import type { Cat, FoodEaten } from './cat';
import type { ServingTime } from './ration/servingTime';

export const chooseServingTime = (cat: Cat, foodId: string, servingTime: ServingTime): Cat => {
    const chosen = <Eaten extends FoodEaten>(eaten: Eaten): Eaten =>
        eaten.foodId === foodId ? { ...eaten, servingTime } : eaten;
    return { ...cat, pellets: cat.pellets.map(chosen), wetFoods: cat.wetFoods.map(chosen) };
};
