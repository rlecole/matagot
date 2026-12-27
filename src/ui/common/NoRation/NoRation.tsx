import styles from './NoRation.module.css';

interface Props {
    foodName: string;
}

export function NoRation({ foodName }: Props) {
    return (
        <p role="alert" className={styles.alert}>
            <b>No ration.</b> &quot;{foodName}&quot; no longer fits the food catalog for this cat. Change its weight,
            activity level or foods.
        </p>
    );
}
