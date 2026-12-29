import type { Page } from '@playwright/test';
import { standInDrive } from '../src/infrastructure/google/mocks/standInDrive';

// Stands in for Google's sign-in script, so no journey reaches Google: its token client gives a token at once,
// as when the Owner agrees in Google's window, and a new one at each Sign-in: token-1, then token-2.
const STAND_IN_GOOGLE_SCRIPT = `let tokens = 0;
window.google = { accounts: { oauth2: {
    initTokenClient: (config) => ({
        requestAccessToken: () => {
            tokens += 1;
            config.callback({ access_token: 'token-' + tokens, expires_in: 3599, scope: config.scope });
        },
    }),
    hasGrantedAllScopes: (response, ...scopes) => scopes.every((scope) => response.scope.split(' ').includes(scope)),
} } };`;

export const standInGoogle = (page: Page) =>
    page.route('https://accounts.google.com/**', (route) =>
        route.fulfill({ contentType: 'text/javascript', body: STAND_IN_GOOGLE_SCRIPT }),
    );

const DRIVE_HEADERS = {
    'access-control-allow-origin': '*',
    'access-control-allow-headers': 'authorization, content-type',
    'access-control-allow-methods': 'GET, POST, PATCH',
};

// Stands in for Drive, so no journey reaches Google: it holds the Settings file given, or none.
export const driveHolding = async (page: Page, settingsFile?: unknown) => {
    const drive = standInDrive({ token: 'token-1' });
    if (settingsFile !== undefined) {
        drive.addFile({ modifiedTime: new Date('2026-12-01'), content: JSON.stringify(settingsFile) });
    }
    await page.route('https://www.googleapis.com/**', async (route) => {
        const request = route.request();
        if (request.method() === 'OPTIONS') {
            await route.fulfill({ status: 204, headers: DRIVE_HEADERS });
            return;
        }
        const answer = await drive.fetch(request.url(), {
            method: request.method(),
            headers: request.headers(),
            body: request.postData() ?? undefined,
        });
        await route.fulfill({ status: answer.status, headers: DRIVE_HEADERS, body: await answer.text() });
    });
    return drive;
};
