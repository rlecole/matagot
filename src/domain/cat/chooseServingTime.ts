import type { ServingTime } from '@/domain/ration/servingTime';
import type { Cat, FoodEaten } from './cat';

export const chooseServingTime = (cat: Cat, foodId: string, servingTime: ServingTime): Cat => {
    const chosen = <Eaten extends FoodEaten>(eaten: Eaten): Eaten =>
        eaten.foodId === foodId ? { ...eaten, servingTime } : eaten;
    return { ...cat, pellets: cat.pellets.map(chosen), wetFoods: cat.wetFoods.map(chosen) };
};
