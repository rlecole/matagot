import type { ReactNode } from 'react';
import styles from './SettingsGroup.module.css';

interface Props {
    title: string;
    children: ReactNode;
}

// Each child is one row of the group.
export function SettingsGroup({ title, children }: Props) {
    return (
        <section>
            <h2 className={styles.title}>{title}</h2>
            <div className={styles.rows}>{children}</div>
        </section>
    );
}
