import type { GuideCalories } from '@/domain/calories/calorieSuggestions';
import type { FoodCaloriesShown } from '@/domain/calories/foodCalories';
import type { Food } from '@/domain/food/food';
import { caloriesShownOf } from '../caloriesShownOf';
import type { PelletsShown } from '../foodsShown';
import { AddFood } from '../AddFood/AddFood';
import { ColumnPicker } from '../ColumnPicker/ColumnPicker';
import { DailyGramsField } from '../DailyGramsField/DailyGramsField';
import { FoodCaloriesLines } from '../FoodCaloriesLines/FoodCaloriesLines';
import { PercentOfTargetField } from '../PercentOfTargetField/PercentOfTargetField';
import { RemoveFood } from '../RemoveFood/RemoveFood';
import { ServingTimePicker } from '../ServingTimePicker/ServingTimePicker';
import { SettingsGroup } from '../SettingsGroup/SettingsGroup';
import styles from './PelletsGroup.module.css';

interface Props {
    pellets: readonly PelletsShown[];
    foodsCalories: readonly FoodCaloriesShown[];
    guideCalories: readonly GuideCalories[];
    pelletsToAdd: readonly Food[];
    onAddPellets: (value: string) => void;
    onRemovePellets: (foodId: string) => void;
    onSetDailyGrams: (foodId: string, text: string) => void;
    onSetPercentOfTarget: (foodId: string, text: string) => void;
    onChooseColumn: (foodId: string, value: string) => void;
    onChooseServingTime: (foodId: string, value: string) => void;
}

export function PelletsGroup({
    pellets,
    foodsCalories,
    guideCalories,
    pelletsToAdd,
    onAddPellets,
    onRemovePellets,
    onSetDailyGrams,
    onSetPercentOfTarget,
    onChooseColumn,
    onChooseServingTime,
}: Props) {
    return (
        <SettingsGroup title="Pellets">
            {pellets.map(({ foodId, name, column, dailyGrams, servingTime, columnChoices }) => {
                const percent = caloriesShownOf(foodsCalories, foodId)?.percentOfTarget;
                return (
                    <div key={foodId} role="group" aria-label={name} className={styles.pellets}>
                        <div className={styles.head}>
                            <span className={styles.name}>
                                {name}
                                <FoodCaloriesLines
                                    foodId={foodId}
                                    foodsCalories={foodsCalories}
                                    guideCalories={guideCalories}
                                    hasPercentField
                                />
                            </span>
                            <span className={styles.right}>
                                <DailyGramsField
                                    name={name}
                                    grams={dailyGrams}
                                    onChange={(text) => onSetDailyGrams(foodId, text)}
                                />
                                {percent !== undefined && (
                                    <PercentOfTargetField
                                        name={name}
                                        percent={percent}
                                        onChange={(text) => onSetPercentOfTarget(foodId, text)}
                                    />
                                )}
                                <RemoveFood name={name} onRemove={() => onRemovePellets(foodId)} />
                            </span>
                        </div>
                        <ServingTimePicker
                            servingTime={servingTime}
                            onChange={(value) => onChooseServingTime(foodId, value)}
                        />
                        <ColumnPicker
                            foodId={foodId}
                            column={column}
                            choices={columnChoices}
                            onChooseColumn={onChooseColumn}
                        />
                    </div>
                );
            })}
            {pellets.length === 0 && <p className={styles.none}>No pellets: wet food only.</p>}
            <AddFood label="Add pellets" foods={pelletsToAdd} onAdd={onAddPellets} />
        </SettingsGroup>
    );
}
