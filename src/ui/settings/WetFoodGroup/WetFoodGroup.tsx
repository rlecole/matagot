import type { CanStep } from '@/domain/cat/cans';
import type { GuideCalories } from '@/domain/calories/calorieSuggestions';
import type { FoodCaloriesShown } from '@/domain/calories/foodCalories';
import type { Food } from '@/domain/food/food';
import { CanStepper } from '@/ui/common/CanStepper/CanStepper';
import type { WetFoodShown } from '../foodsShown';
import { AddFood } from '../AddFood/AddFood';
import { ColumnPicker } from '../ColumnPicker/ColumnPicker';
import { FoodCaloriesLines } from '../FoodCaloriesLines/FoodCaloriesLines';
import { RemoveFood } from '../RemoveFood/RemoveFood';
import { ServingTimePicker } from '../ServingTimePicker/ServingTimePicker';
import { SettingsGroup } from '../SettingsGroup/SettingsGroup';
import styles from './WetFoodGroup.module.css';

interface Props {
    wetFoods: readonly WetFoodShown[];
    isCanStepLineShown: boolean;
    foodsCalories: readonly FoodCaloriesShown[];
    guideCalories: readonly GuideCalories[];
    wetFoodsToAdd: readonly Food[];
    onAddWetFood: (value: string) => void;
    onRemoveWetFood: (foodId: string) => void;
    onChooseColumn: (foodId: string, value: string) => void;
    onChooseServingTime: (foodId: string, value: string) => void;
    onStepCans: (step: CanStep) => void;
}

export function WetFoodGroup({
    wetFoods,
    isCanStepLineShown,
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
            {isCanStepLineShown && (
                <p role="note" className={styles.canStepLine}>
                    Changing the cans adjusts the pellets to keep the day&apos;s calories.
                </p>
            )}
            {wetFoods.map((wetFood) => (
                <div key={wetFood.foodId} role="group" aria-label={wetFood.name} className={styles.wetFood}>
                    <div className={styles.head}>
                        <span>
                            {wetFood.name}
                            <FoodCaloriesLines
                                foodId={wetFood.foodId}
                                foodsCalories={foodsCalories}
                                guideCalories={guideCalories}
                            />
                        </span>
                        <RemoveFood name={wetFood.name} onRemove={() => onRemoveWetFood(wetFood.foodId)} />
                    </div>
                    <CanStepper
                        quarterCans={wetFood.dailyQuarterCans}
                        onStep={(direction) => onStepCans({ foodId: wetFood.foodId, direction })}
                    />
                    <ServingTimePicker
                        servingTime={wetFood.servingTime}
                        onChange={(value) => onChooseServingTime(wetFood.foodId, value)}
                    />
                    <ColumnPicker
                        foodId={wetFood.foodId}
                        column={wetFood.column}
                        choices={wetFood.columnChoices}
                        onChooseColumn={onChooseColumn}
                    />
                </div>
            ))}
            <AddFood label="Add wet food" foods={wetFoodsToAdd} onAdd={onAddWetFood} />
        </SettingsGroup>
    );
}
