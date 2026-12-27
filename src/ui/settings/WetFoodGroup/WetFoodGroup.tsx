import { useId } from 'react';
import type { Food } from '@/domain/food';
import type { Meal } from '@/domain/servedAt';
import type { StepDirection } from '@/domain/stepDirection';
import type { WetFoodShown } from '@/domain/wetFoods';
import { CanSteppers } from '@/ui/common/CanSteppers/CanSteppers';
import { AddFood } from '../AddFood/AddFood';
import { RemoveFood } from '../RemoveFood/RemoveFood';
import { SettingsGroup } from '../SettingsGroup/SettingsGroup';
import styles from './WetFoodGroup.module.css';

interface Props {
    wetFoods: readonly WetFoodShown[];
    wetFoodsToAdd: readonly Food[];
    onAddWetFood: (value: string) => void;
    onRemoveWetFood: (foodId: string) => void;
    onChooseColumn: (foodId: string, value: string) => void;
    onStepCans: (foodId: string, meal: Meal, direction: StepDirection) => void;
}

interface ColumnPickerProps {
    wetFood: WetFoodShown;
    columns: readonly string[];
    onChooseColumn: Props['onChooseColumn'];
}

function ColumnPicker({ wetFood, columns, onChooseColumn }: ColumnPickerProps) {
    const columnId = useId();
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
                        <span>{wetFood.name}</span>
                        <RemoveFood name={wetFood.name} onRemove={() => onRemoveWetFood(wetFood.foodId)} />
                    </div>
                    <CanSteppers
                        quarterCans={wetFood}
                        onStep={(meal, direction) => onStepCans(wetFood.foodId, meal, direction)}
                    />
                    {wetFood.columns && (
                        <ColumnPicker wetFood={wetFood} columns={wetFood.columns} onChooseColumn={onChooseColumn} />
                    )}
                </div>
            ))}
            <AddFood label="Add wet food" foods={wetFoodsToAdd} onAdd={onAddWetFood} />
        </SettingsGroup>
    );
}
