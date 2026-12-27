import { useId } from 'react';
import { canAmount } from '@/domain/canAmount';
import type { Cat } from '@/domain/cat';
import { DomainError } from '@/domain/domainError';
import type { FoodCatalog } from '@/domain/foodCatalog';
import type { ServedRation } from '@/domain/ration';
import { readRation } from '@/domain/readRation';
import { servedAt } from '@/domain/servedAt';
import { MealTile } from '../MealTile/MealTile';
import { circleColour } from './circleColour';
import styles from './CatCard.module.css';

interface Props {
    cat: Cat;
    position: number;
    catalog: FoodCatalog;
}

interface LineProps {
    cat: Cat;
    ration: ServedRation;
}

function DayLine({ cat, ration }: LineProps) {
    const { dayPercentage, nearestCanCount } = ration;
    const target = `the target is ${cat.portionSize}%`;
    if (ration.pellets.length === 0) {
        const nearest = nearestCanCount && canAmount(nearestCanCount.quarterCans);
        const hint = nearest && `${nearest.count} ${nearest.unit} a day comes nearest`;
        return (
            <p role="status" className={`${styles.line} ${styles.info}`}>
                <b>No pellets.</b> These Cans make {dayPercentage}% of Royal Canin&apos;s recommendation; {target}.
                {nearestCanCount && ` ${hint} (${nearestCanCount.dayPercentage}% of ${cat.portionSize}%).`}
            </p>
        );
    }
    if (ration.isOverTarget) {
        return (
            <p role="alert" className={`${styles.line} ${styles.warn}`}>
                <b>Over target.</b> The Wet food alone makes {dayPercentage}% of Royal Canin&apos;s recommendation;{' '}
                {target}.
            </p>
        );
    }
    return null;
}

function Body({ cat, catalog }: Omit<Props, 'position'>) {
    const ration = readRation(cat, catalog);
    if (ration instanceof DomainError) {
        return (
            <p role="alert" className={`${styles.line} ${styles.err}`}>
                <b>No ration.</b> {ration.message}
            </p>
        );
    }
    if (ration.kind === 'no-food') {
        return (
            <p role="status" className={`${styles.line} ${styles.warn}`}>
                No food chosen yet.
            </p>
        );
    }
    return (
        <>
            <div className={styles.meals}>
                <MealTile meal="morning" served={servedAt(ration, 'morning')} />
                <MealTile meal="evening" served={servedAt(ration, 'evening')} />
            </div>
            <DayLine cat={cat} ration={ration} />
        </>
    );
}

export function CatCard({ cat, position, catalog }: Props) {
    const nameId = useId();

    return (
        <article className={styles.card} aria-labelledby={nameId}>
            <header className={styles.head}>
                <span
                    className={styles.initial}
                    style={{ background: circleColour(position) }}
                    aria-hidden="true"
                    data-testid="initial"
                >
                    {cat.name.charAt(0).toUpperCase()}
                </span>
                <div className={styles.who}>
                    <h2 id={nameId} className={styles.name}>
                        {cat.name}
                    </h2>
                    <p className={styles.basis}>
                        {cat.portionSize}% portion · {cat.referenceWeightLb} lb · {cat.activityLevel} activity
                    </p>
                </div>
            </header>
            <Body cat={cat} catalog={catalog} />
        </article>
    );
}
