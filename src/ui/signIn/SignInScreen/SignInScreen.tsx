import markUrl from '@/ui/common/mark.svg';
import styles from './SignInScreen.module.css';

interface Props {
    onSignIn: () => void;
}

export function SignInScreen({ onSignIn }: Props) {
    return (
        <main className={styles.screen}>
            <img className={styles.mark} src={markUrl} alt="Matagot" />
            <button className={styles.signIn} type="button" onClick={onSignIn}>
                Sign in with Google
            </button>
        </main>
    );
}
