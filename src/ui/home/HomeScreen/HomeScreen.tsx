import type { Cat } from '@/domain/cat';
import type { FoodCatalog } from '@/domain/foodCatalog';
import markUrl from '@/ui/common/mark.svg';
import { CatCard } from '../CatCard/CatCard';
import { formatDay } from './formatDay';
import { formatLongDate } from './formatLongDate';
import styles from './HomeScreen.module.css';

interface Props {
    today: Date;
    signInBy: Date;
    cats: readonly Cat[];
    catalog: FoodCatalog;
}

export function HomeScreen({ today, signInBy, cats, catalog }: Props) {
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
                <CatCard key={cat.id} cat={cat} position={position} catalog={catalog} />
            ))}
            <p className={styles.foot}>Sign in again before {formatLongDate(signInBy)} to keep the page working.</p>
        </main>
    );
}
