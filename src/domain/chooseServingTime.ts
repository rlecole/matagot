import type { Cat, FoodEaten } from './cat';
import { servingTimeIn } from './servingTime';

// Undefined, and the Cat stays as it is, when the value is not a Serving time.
export const chooseServingTime = (cat: Cat, foodId: string, value: string): Cat | undefined => {
    const servingTime = servingTimeIn(value);
    if (servingTime === undefined) {
        return undefined;
    }
    const chosen = <Eaten extends FoodEaten>(eaten: Eaten): Eaten =>
        eaten.foodId === foodId ? { ...eaten, servingTime } : eaten;
    return { ...cat, pellets: cat.pellets.map(chosen), wetFoods: cat.wetFoods.map(chosen) };
};
