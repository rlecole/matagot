import { Notice } from '../Notice/Notice';

interface Props {
    // What is wrong in the file, as its reader words it.
    reason: string;
}

// Drawn alone: a file that cannot be read is never written over, so nothing that could save is shown.
export function UnreadableNotice({ reason }: Props) {
    return (
        <Notice label="Settings file unreadable">
            <p>
                The Settings file in your Drive cannot be read. Fix it there, or bring back an earlier version from its
                version history, then reload the page.
            </p>
            <p>{reason}</p>
        </Notice>
    );
}
