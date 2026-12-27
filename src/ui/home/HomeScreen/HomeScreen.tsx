import markUrl from '@/ui/common/mark.svg';
import { formatDay } from './formatDay';
import { formatLongDate } from './formatLongDate';
import styles from './HomeScreen.module.css';

interface Props {
    today: Date;
    signInBy: Date;
}

export function HomeScreen({ today, signInBy }: Props) {
    return (
        <main className={styles.screen}>
            <header className={styles.top}>
                <h1 className={styles.title}>
                    <img className={styles.mark} src={markUrl} alt="" />
                    Matagot
                </h1>
                <span className={styles.date}>{formatDay(today)}</span>
            </header>
            <p className={styles.foot}>Sign in again before {formatLongDate(signInBy)} to keep the page working.</p>
        </main>
    );
}
