import type { ReactNode } from 'react';
import styles from './Notice.module.css';

interface Props {
    // Tells this notice from the others.
    label: string;
    children: ReactNode;
}

// What the page has to tell the Owner about the Settings file, above the screen it concerns.
export function Notice({ label, children }: Props) {
    return (
        <div className={styles.notice} role="alert" aria-label={label}>
            {children}
        </div>
    );
}
