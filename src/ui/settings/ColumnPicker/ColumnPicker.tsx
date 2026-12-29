import type { ColumnChoice } from '@/domain/guideColumns';
import { FoodSelect } from '../FoodSelect/FoodSelect';

interface Props {
    foodId: string;
    column?: string;
    choices: readonly ColumnChoice[];
    onChooseColumn: (foodId: string, value: string) => void;
}

export function ColumnPicker({ foodId, column, choices, onChooseColumn }: Props) {
    if (choices.length === 0) {
        return null;
    }
    return (
        <FoodSelect
            label="Guide column"
            value={column}
            options={choices.map((choice) => ({ value: choice.column, label: choice.label }))}
            onChange={(value) => onChooseColumn(foodId, value)}
        />
    );
}
