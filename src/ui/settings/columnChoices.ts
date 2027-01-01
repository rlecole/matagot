import { foodOrNoneIn, type FoodCatalog } from '@/domain/food/foodCatalog';
import { columnsToChooseFrom } from '@/domain/food/guideColumns';

export interface ColumnChoice {
    readonly column: string;
    readonly label: string;
}

export const columnChoicesOf = (catalog: FoodCatalog, foodId: string): readonly ColumnChoice[] => {
    const food = foodOrNoneIn(catalog, foodId);
    if (food === undefined) {
        return [];
    }
    const isByActivity = food.guide?.columns === 'activity';
    return columnsToChooseFrom(food).map((column) => ({ column, label: isByActivity ? `${column} activity` : column }));
};
