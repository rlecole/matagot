// Stands in for the `google` global that Google's sign-in script puts on the page: its token client
// answers each request the way the test says Google answers it, and keeps the options it was asked with.
// Google names its options and its answer in snake_case; the keys are written as strings to keep its names.
export type GoogleAnswer = { token: string } | { error: string } | { windowProblem: string };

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
                call(options, 'callback', { ['access_token']: answer.token });
            } else if ('error' in answer) {
                call(options, 'callback', { error: answer.error });
            } else {
                call(options, 'error_callback', { type: answer.windowProblem });
            }
        },
    });
    return { google: { accounts: { oauth2: { initTokenClient } } }, asked };
};
