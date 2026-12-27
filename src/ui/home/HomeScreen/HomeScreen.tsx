import type { FoodCatalog } from '@/domain/foodCatalog';
import type { SettingsStore } from '@/use-cases/settings/settingsStore';
import markUrl from '@/ui/common/mark.svg';
import { CatCard } from '../CatCard/CatCard';
import { UnsavedBar } from '../UnsavedBar/UnsavedBar';
import { type SavedSettings, useTryOut } from '../useTryOut/useTryOut';
import { formatDay } from './formatDay';
import { formatLongDate } from './formatLongDate';
import styles from './HomeScreen.module.css';

interface Props {
    today: Date;
    signInBy: Date;
    store: SettingsStore;
    opened: SavedSettings;
    catalog: FoodCatalog;
}

export function HomeScreen({ today, signInBy, store, opened, catalog }: Props) {
    const { settingsFile, isTryOut, isSaving, handleStepCans, handleCancel, handleSave } = useTryOut(store, opened);

    return (
        <main className={styles.screen}>
            <header className={styles.top}>
                <h1 className={styles.title}>
                    <img className={styles.mark} src={markUrl} alt="" />
                    Matagot
                </h1>
                <span className={styles.date}>{formatDay(today)}</span>
            </header>
            {settingsFile.cats.map((cat, position) => (
                <CatCard
                    key={cat.id}
                    cat={cat}
                    position={position}
                    catalog={catalog}
                    onStepCans={(foodId, meal, direction) => handleStepCans(cat.id, foodId, meal, direction)}
                />
            ))}
            <p className={styles.foot}>Sign in again before {formatLongDate(signInBy)} to keep the page working.</p>
            {isTryOut && <UnsavedBar isSaving={isSaving} onCancel={handleCancel} onSave={handleSave} />}
        </main>
    );
}
