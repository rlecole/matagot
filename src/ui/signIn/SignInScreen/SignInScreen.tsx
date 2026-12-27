import markUrl from '@/ui/common/mark.svg';
import styles from './SignInScreen.module.css';

interface Props {
    problem: string | undefined;
    onSignIn: () => void;
}

export function SignInScreen({ problem, onSignIn }: Props) {
    return (
        <main className={styles.screen}>
            <img className={styles.mark} src={markUrl} alt="Matagot" />
            {problem !== undefined && (
                <p className={styles.problem} role="alert">
                    {problem}
                </p>
            )}
            <button className={styles.signIn} type="button" onClick={onSignIn}>
                Sign in with Google
            </button>
        </main>
    );
}
