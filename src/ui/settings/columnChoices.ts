import { foodOrNoneIn, type FoodCatalog } from '@/domain/foodCatalog';
import { columnsToChooseFrom } from '@/domain/guideColumns';

export interface ColumnChoice {
    readonly column: string;
    readonly label: string;
}

// None for a food gone from the Food catalog.
export const columnChoicesOf = (catalog: FoodCatalog, foodId: string): readonly ColumnChoice[] => {
    const food = foodOrNoneIn(catalog, foodId);
    if (food === undefined) {
        return [];
    }
    const isByActivity = food.guide?.columns === 'activity';
    return columnsToChooseFrom(food).map((column) => ({ column, label: isByActivity ? `${column} activity` : column }));
};
