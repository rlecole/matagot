// Stands in for the `google` global that Google's sign-in script puts on the page: its token client
// answers each request the way the test says Google answers it, and keeps the options it was asked with.
// A token comes with the scopes the Owner granted: the one the page asks for, unless the test says otherwise.
export type GoogleAnswer = { token: string; grantedScope?: string } | { error: string } | { windowProblem: string };

const DRIVE_FILES_OF_THE_PAGE = 'https://www.googleapis.com/auth/drive.file';

type Options = Record<string, unknown>;

type Handler = (argument: Options) => void;

const isHandler = (value: unknown): value is Handler => typeof value === 'function';

const call = (options: Options, name: string, argument: Options) => {
    const handler = options[name];
    if (isHandler(handler)) {
        handler(argument);
    }
};

export const standInGoogle = (answer: GoogleAnswer) => {
    const asked: Options[] = [];
    const initTokenClient = (options: Options) => ({
        requestAccessToken: () => {
            asked.push(options);
            if ('token' in answer) {
                const scope = answer.grantedScope ?? DRIVE_FILES_OF_THE_PAGE;
                call(options, 'callback', { access_token: answer.token, scope });
            } else if ('error' in answer) {
                call(options, 'callback', { error: answer.error });
            } else {
                call(options, 'error_callback', { type: answer.windowProblem });
            }
        },
    });
    // Google's check reads the space-separated scopes of the token response.
    const hasGrantedAllScopes = (response: Options, ...scopes: string[]) => {
        const granted = typeof response.scope === 'string' ? response.scope.split(' ') : [];
        return scopes.every((scope) => granted.includes(scope));
    };
    return { google: { accounts: { oauth2: { initTokenClient, hasGrantedAllScopes } } }, asked };
};
