import { type ReactNode, useId } from 'react';
import styles from './SettingsGroup.module.css';

interface Props {
    title: string;
    children: ReactNode;
}

// Each child is one row of the group.
export function SettingsGroup({ title, children }: Props) {
    const titleId = useId();
    return (
        <section role="group" aria-labelledby={titleId}>
            <h2 id={titleId} className={styles.title}>
                {title}
            </h2>
            <div className={styles.rows}>{children}</div>
        </section>
    );
}
