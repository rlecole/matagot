import type { ReactNode } from 'react';
import styles from './Notice.module.css';

interface Props {
    children: ReactNode;
}

// What the page has to tell the Owner about the Settings file, above the screen it concerns.
export function Notice({ children }: Props) {
    return (
        <div className={styles.notice} role="alert">
            {children}
        </div>
    );
}
