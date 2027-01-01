import type { CanStep } from '@/domain/cat/cans';
import type { Cat } from '@/domain/cat/cat';
import type { FoodCatalog } from '@/domain/food/foodCatalog';
import markUrl from '@/ui/common/mark.svg';
import { formatLongDate } from '@/ui/common/formatLongDate';
import { CatCard } from '../CatCard/CatCard';
import { formatDay } from './formatDay';
import styles from './HomeScreen.module.css';

interface Props {
    today: Date;
    signInBy: Date;
    cats: readonly Cat[];
    catalog: FoodCatalog;
    onEdit: (catId: string) => void;
    onStepCans: (catId: string, step: CanStep) => void;
    onAddCat: () => void;
}

export function HomeScreen({ today, signInBy, cats, catalog, onEdit, onStepCans, onAddCat }: Props) {
    return (
        <main className={styles.screen}>
            <header className={styles.top}>
                <h1 className={styles.title}>
                    <img className={styles.mark} src={markUrl} alt="" />
                    Matagot
                </h1>
                <span className={styles.date}>{formatDay(today)}</span>
            </header>
            {cats.map((cat, position) => (
                <CatCard
                    key={cat.id}
                    cat={cat}
                    position={position}
                    catalog={catalog}
                    onEdit={() => onEdit(cat.id)}
                    onStepCans={(step) => onStepCans(cat.id, step)}
                />
            ))}
            <button type="button" className={styles.add} onClick={onAddCat}>
                + Add a cat
            </button>
            <p className={styles.foot}>Sign in again before {formatLongDate(signInBy)} to keep the page working.</p>
        </main>
    );
}
