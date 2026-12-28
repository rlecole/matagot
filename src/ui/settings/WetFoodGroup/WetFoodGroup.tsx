import { useId } from 'react';
import type { CanStep } from '@/domain/cans';
import type { GuideCalories } from '@/domain/calorieSuggestions';
import type { Food } from '@/domain/food';
import type { WetFoodShown } from '@/domain/wetFoods';
import { CanStepper } from '@/ui/common/CanStepper/CanStepper';
import { AddFood } from '../AddFood/AddFood';
import { GuideCaloriesLine } from '../GuideCaloriesLine/GuideCaloriesLine';
import { RemoveFood } from '../RemoveFood/RemoveFood';
import { SettingsGroup } from '../SettingsGroup/SettingsGroup';
import styles from './WetFoodGroup.module.css';

interface Props {
    wetFoods: readonly WetFoodShown[];
    guideCalories: readonly GuideCalories[];
    wetFoodsToAdd: readonly Food[];
    onAddWetFood: (value: string) => void;
    onRemoveWetFood: (foodId: string) => void;
    onChooseColumn: (foodId: string, value: string) => void;
    onStepCans: (step: CanStep) => void;
}

interface ColumnPickerProps {
    wetFood: WetFoodShown;
    onChooseColumn: Props['onChooseColumn'];
}

function ColumnPicker({ wetFood, onChooseColumn }: ColumnPickerProps) {
    const columnId = useId();
    const { columns } = wetFood;
    if (columns === undefined) {
        return null;
    }
    return (
        <div className={styles.column}>
            <label htmlFor={columnId} className={styles.sub}>
                Guide column
            </label>
            <select
                id={columnId}
                className={styles.field}
                value={wetFood.column ?? wetFood.columnNoLongerNamed ?? ''}
                onChange={(event) => onChooseColumn(wetFood.foodId, event.target.value)}
            >
                {wetFood.column === undefined && (
                    <option value={wetFood.columnNoLongerNamed ?? ''} disabled>
                        {wetFood.columnNoLongerNamed ?? 'Choose a column'}
                    </option>
                )}
                {columns.map((column) => (
                    <option key={column} value={column}>
                        {column}
                    </option>
                ))}
            </select>
        </div>
    );
}

export function WetFoodGroup({
    wetFoods,
    guideCalories,
    wetFoodsToAdd,
    onAddWetFood,
    onRemoveWetFood,
    onChooseColumn,
    onStepCans,
}: Props) {
    return (
        <SettingsGroup title="Wet food">
            {wetFoods.map((wetFood) => (
                <div key={wetFood.foodId} role="group" aria-label={wetFood.name} className={styles.wetFood}>
                    <div className={styles.head}>
                        <span>
                            {wetFood.name}
                            <GuideCaloriesLine foodId={wetFood.foodId} guideCalories={guideCalories} />
                        </span>
                        <RemoveFood name={wetFood.name} onRemove={() => onRemoveWetFood(wetFood.foodId)} />
                    </div>
                    <CanStepper
                        quarterCans={wetFood.dailyQuarterCans}
                        onStep={(direction) => onStepCans({ foodId: wetFood.foodId, direction })}
                    />
                    <ColumnPicker wetFood={wetFood} onChooseColumn={onChooseColumn} />
                </div>
            ))}
            <AddFood label="Add wet food" foods={wetFoodsToAdd} onAdd={onAddWetFood} />
        </SettingsGroup>
    );
}
