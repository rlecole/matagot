import { useId } from 'react';
import type { CanStep } from '@/domain/cans';
import type { GuideCalories } from '@/domain/calorieSuggestions';
import type { FoodCalories } from '@/domain/foodCalories';
import type { Food } from '@/domain/food';
import { SERVING_TIMES, type ServingTime } from '@/domain/servingTime';
import type { WetFoodShown } from '@/domain/wetFoods';
import { CanStepper } from '@/ui/common/CanStepper/CanStepper';
import { AddFood } from '../AddFood/AddFood';
import { ColumnPicker } from '../ColumnPicker/ColumnPicker';
import { FoodCaloriesLine } from '../FoodCaloriesLine/FoodCaloriesLine';
import { GuideCaloriesLine } from '../GuideCaloriesLine/GuideCaloriesLine';
import { RemoveFood } from '../RemoveFood/RemoveFood';
import { SettingsGroup } from '../SettingsGroup/SettingsGroup';
import styles from './WetFoodGroup.module.css';

interface Props {
    wetFoods: readonly WetFoodShown[];
    foodsCalories: readonly FoodCalories[];
    guideCalories: readonly GuideCalories[];
    wetFoodsToAdd: readonly Food[];
    onAddWetFood: (value: string) => void;
    onRemoveWetFood: (foodId: string) => void;
    onChooseColumn: (foodId: string, value: string) => void;
    onChooseServingTime: (foodId: string, value: string) => void;
    onStepCans: (step: CanStep) => void;
}

const SERVING_TIME_NAMES = {
    both: 'Both meals',
    morning: 'Morning only',
    evening: 'Evening only',
} as const satisfies Record<ServingTime, string>;

interface ServingTimePickerProps {
    wetFood: WetFoodShown;
    onChooseServingTime: Props['onChooseServingTime'];
}

function ServingTimePicker({ wetFood, onChooseServingTime }: ServingTimePickerProps) {
    const servingTimeId = useId();
    return (
        <div className={styles.column}>
            <label htmlFor={servingTimeId} className={styles.sub}>
                Serving time
            </label>
            <select
                id={servingTimeId}
                className={styles.field}
                value={wetFood.servingTime}
                onChange={(event) => onChooseServingTime(wetFood.foodId, event.target.value)}
            >
                {SERVING_TIMES.map((servingTime) => (
                    <option key={servingTime} value={servingTime}>
                        {SERVING_TIME_NAMES[servingTime]}
                    </option>
                ))}
            </select>
        </div>
    );
}

export function WetFoodGroup({
    wetFoods,
    foodsCalories,
    guideCalories,
    wetFoodsToAdd,
    onAddWetFood,
    onRemoveWetFood,
    onChooseColumn,
    onChooseServingTime,
    onStepCans,
}: Props) {
    return (
        <SettingsGroup title="Wet food">
            {wetFoods.map((wetFood) => (
                <div key={wetFood.foodId} role="group" aria-label={wetFood.name} className={styles.wetFood}>
                    <div className={styles.head}>
                        <span>
                            {wetFood.name}
                            <FoodCaloriesLine foodId={wetFood.foodId} foodsCalories={foodsCalories} />
                            <GuideCaloriesLine foodId={wetFood.foodId} guideCalories={guideCalories} />
                        </span>
                        <RemoveFood name={wetFood.name} onRemove={() => onRemoveWetFood(wetFood.foodId)} />
                    </div>
                    <CanStepper
                        quarterCans={wetFood.dailyQuarterCans}
                        onStep={(direction) => onStepCans({ foodId: wetFood.foodId, direction })}
                    />
                    <ServingTimePicker wetFood={wetFood} onChooseServingTime={onChooseServingTime} />
                    <ColumnPicker
                        foodId={wetFood.foodId}
                        column={wetFood.column}
                        guideColumns={wetFood.guideColumns}
                        onChooseColumn={onChooseColumn}
                    />
                </div>
            ))}
            <AddFood label="Add wet food" foods={wetFoodsToAdd} onAdd={onAddWetFood} />
        </SettingsGroup>
    );
}
