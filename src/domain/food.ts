export const ACTIVITY_LEVELS = ['low', 'normal', 'high'] as const;

export type ActivityLevel = (typeof ACTIVITY_LEVELS)[number];

export const QUARTERS_PER_CAN = 4;

export interface GuideRow {
    readonly lb: number;
    // Grams per day, by column: an Activity level, or a name the guide gives.
    readonly grams: Readonly<Record<string, number>>;
}

export interface FeedingGuide {
    readonly columns: 'activity' | readonly string[];
    readonly rows: readonly GuideRow[];
}

interface FoodBase {
    // Settings refer to a food by it, so renaming a product does not break a Cat.
    readonly id: string;
    readonly name: string;
    // kcal ME per kg, as fed.
    readonly calorieFigure: number;
    // A food may have none: its Calorie figure is then all the page knows of it.
    readonly guide?: FeedingGuide;
}

export type Food =
    (FoodBase & { readonly kind: 'pellets' }) | (FoodBase & { readonly kind: 'wet'; readonly canGrams: number });
