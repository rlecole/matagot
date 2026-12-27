import { useId } from 'react';
import { canAmount } from '@/domain/canAmount';
import type { Meal, ServedAtMeal } from '@/domain/servedAt';
import styles from './MealTile.module.css';

const MEALS = {
    morning: { icon: '☀︎', name: 'Morning' },
    evening: { icon: '☾', name: 'Evening' },
} as const satisfies Record<Meal, { icon: string; name: string }>;

interface Props {
    meal: Meal;
    served: ServedAtMeal;
    // The settings screen draws the tiles smaller, above its groups.
    isSmall?: boolean;
}

interface AmountProps {
    isInWords: boolean;
    count: string;
    unit: string;
    label: string;
    name: string;
}

function Amount({ isInWords, count, unit, label, name }: AmountProps) {
    return (
        <li>
            <span className={isInWords ? styles.amountInWords : styles.amount}>
                {count} <small className={styles.unit}>{unit}</small>
            </span>{' '}
            <span className={styles.food}>
                <b className={styles.label}>{label}</b> {name}
            </span>
        </li>
    );
}

export function MealTile({ meal, served, isSmall = false }: Props) {
    const titleId = useId();
    const isEmpty = served.pellets.length === 0 && served.wetFoods.length === 0;

    return (
        <section className={`${styles.tile} ${styles[meal]} ${isSmall ? styles.small : ''}`} aria-labelledby={titleId}>
            <h3 className={styles.title}>
                <span aria-hidden="true">{MEALS[meal].icon} </span>
                <span id={titleId}>{MEALS[meal].name}</span>
            </h3>
            {isEmpty ? (
                <p className={styles.nothing}>Nothing</p>
            ) : (
                <ul className={styles.amounts}>
                    {served.pellets.map(({ food, grams }) => (
                        <Amount
                            key={food.id}
                            isInWords={false}
                            count={String(grams)}
                            unit="g"
                            label="Pellets"
                            name={food.name}
                        />
                    ))}
                    {served.wetFoods.map(({ food, quarterCans }) => (
                        <Amount key={food.id} isInWords {...canAmount(quarterCans)} label="Wet food" name={food.name} />
                    ))}
                </ul>
            )}
        </section>
    );
}
