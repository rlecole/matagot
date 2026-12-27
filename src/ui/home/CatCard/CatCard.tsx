import { useId } from 'react';
import { canAmount } from '@/domain/canAmount';
import type { Cat } from '@/domain/cat';
import type { FoodCatalog } from '@/domain/foodCatalog';
import { NoProgram } from '@/domain/noProgram';
import { rationNotice, type RationNotice } from '@/domain/rationNotice';
import { readRation } from '@/domain/readRation';
import { servedAt } from '@/domain/servedAt';
import { MealTile } from '../MealTile/MealTile';
import { circleColour } from './circleColour';
import styles from './CatCard.module.css';

// The glossary's words for each Activity level, kept apart from the values stored in the Settings.
const ACTIVITY_LEVEL_WORDS = {
    low: 'low activity',
    normal: 'normal activity',
    high: 'high activity',
} as const satisfies Record<Cat['activityLevel'], string>;

interface Props {
    cat: Cat;
    position: number;
    catalog: FoodCatalog;
}

interface NoticeProps {
    notice: RationNotice;
    portionSize: number;
}

function Notice({ notice, portionSize }: NoticeProps) {
    const against = (percentage: number) =>
        `${percentage}% of Royal Canin's recommendation; the target is ${portionSize}%.`;
    switch (notice.kind) {
        case 'no-program':
            return (
                <p role="alert" className={`${styles.line} ${styles.err}`}>
                    <b>No ration.</b> &quot;{notice.foodName}&quot; no longer fits the food catalog for this cat. Edit
                    the cat to fix it.
                </p>
            );
        case 'no-food':
            return (
                <p role="status" className={`${styles.line} ${styles.warn}`}>
                    No food chosen yet.
                </p>
            );
        case 'over-target':
            return (
                <p role="alert" className={`${styles.line} ${styles.warn}`}>
                    <b>Over target.</b> Wet food alone is {against(notice.dayPercentage)} No pellets.
                </p>
            );
        case 'no-pellets': {
            const made = `These cans make ${against(notice.dayPercentage)}`;
            const { nearest } = notice;
            if (nearest === undefined) {
                return (
                    <p role="status" className={`${styles.line} ${styles.info}`}>
                        <b>No pellets.</b> {made}
                    </p>
                );
            }
            const { count, unit } = canAmount(nearest.quarterCans);
            return (
                <p role="status" className={`${styles.line} ${styles.info}`}>
                    <b>
                        No pellets. {count} {unit} a day reaches the target
                    </b>{' '}
                    ({nearest.dayPercentage}% of {portionSize}%). {nearest.isWhatIsSet ? 'That is what is set.' : made}
                </p>
            );
        }
    }
}

function Body({ cat, catalog }: Omit<Props, 'position'>) {
    const ration = readRation(cat, catalog);
    const notice = rationNotice(ration);
    return (
        <>
            {!(ration instanceof NoProgram) && ration.kind === 'served' && (
                <div className={styles.meals}>
                    <MealTile meal="morning" served={servedAt(ration, 'morning')} />
                    <MealTile meal="evening" served={servedAt(ration, 'evening')} />
                </div>
            )}
            {notice && <Notice notice={notice} portionSize={cat.portionSize} />}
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
                    <p className={styles.basis} data-testid="basis">
                        {cat.portionSize}% portion · {cat.referenceWeightLb} lb ·{' '}
                        {ACTIVITY_LEVEL_WORDS[cat.activityLevel]}
                    </p>
                </div>
            </header>
            <Body cat={cat} catalog={catalog} />
        </article>
    );
}
