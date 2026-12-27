import { DomainError } from '@/domain/domainError';
import type { GoogleAccount } from '@/use-cases/signIn/googleAccount';

// The one scope that reaches only the files the page created.
const DRIVE_FILES_OF_THE_PAGE = 'https://www.googleapis.com/auth/drive.file';

const CLOSED = "Google's window was closed before the sign-in finished.";
const BLOCKED = "Google's window could not open. Allow pop-ups for this page, then try again.";
const UNFINISHED = "Google's sign-in did not finish. Try again.";
const NOT_LOADED = "Google's sign-in has not loaded. Check the connection, then reload the page.";
const NO_ACCESS = 'Google gave the page no access to its files. Try again, and allow it.';

interface OAuth2 {
    initTokenClient: (config: Record<string, unknown>) => { requestAccessToken: () => void };
    hasGrantedAllScopes: (response: unknown, ...scopes: string[]) => boolean;
}

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;

const isOAuth2 = (value: unknown): value is OAuth2 =>
    isObject(value) && typeof value.initTokenClient === 'function' && typeof value.hasGrantedAllScopes === 'function';

// Google's script, loaded by index.html, puts its library on the page as the `google` global.
const oauth2OnThePage = (): OAuth2 | undefined => {
    const google: unknown = Reflect.get(globalThis, 'google');
    const library = isObject(google) && isObject(google.accounts) ? google.accounts.oauth2 : undefined;
    return isOAuth2(library) ? library : undefined;
};

const tokenIn = (response: unknown): string | undefined => {
    const token = isObject(response) ? response.access_token : undefined;
    return typeof token === 'string' && token !== '' ? token : undefined;
};

const windowProblemIn = (error: unknown): string => {
    const type = isObject(error) ? error.type : undefined;
    if (type === 'popup_closed') {
        return CLOSED;
    }
    return type === 'popup_failed_to_open' ? BLOCKED : UNFINISHED;
};

export const gisGoogleAccount = (clientId: string): GoogleAccount => ({
    // The executor runs within the tap, so Google may open its window.
    requestAccess: () =>
        new Promise((resolve, reject) => {
            const oauth2 = oauth2OnThePage();
            if (oauth2 === undefined) {
                reject(new DomainError('upstream', NOT_LOADED));
                return;
            }
            const client = oauth2.initTokenClient({
                client_id: clientId,
                scope: DRIVE_FILES_OF_THE_PAGE,
                // The page asks for one scope only, and never for those it was granted before.
                include_granted_scopes: false,
                callback: (response: unknown) => {
                    const token = tokenIn(response);
                    // The Owner may untick the scope in Google's window and still get a token.
                    if (token === undefined || !oauth2.hasGrantedAllScopes(response, DRIVE_FILES_OF_THE_PAGE)) {
                        reject(new DomainError('upstream', NO_ACCESS));
                    } else {
                        resolve(token);
                    }
                },
                error_callback: (error: unknown) => {
                    reject(new DomainError('upstream', windowProblemIn(error)));
                },
            });
            client.requestAccessToken();
        }),
});
