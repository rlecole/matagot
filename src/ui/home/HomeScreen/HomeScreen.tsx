import markUrl from '@/ui/common/mark.svg';
import styles from './HomeScreen.module.css';

interface Props {
    today: Date;
}

export function HomeScreen({ today }: Props) {
    return (
        <main className={styles.screen}>
            <header className={styles.top}>
                <h1 className={styles.title}>
                    <img className={styles.mark} src={markUrl} alt="" />
                    Matagot
                </h1>
                <span className={styles.date}>
                    {today.toLocaleDateString('en', { weekday: 'long', day: 'numeric', month: 'long' })}
                </span>
            </header>
        </main>
    );
}
