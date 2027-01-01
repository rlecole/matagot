import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { parseFoodCatalog } from '@/domain/food/foodCatalog';
import foodCatalogFile from '@/domain/food/foodCatalogFile.json';
import { gisGoogleAccount } from '@/infrastructure/google/gisGoogleAccount';
import { driveSettingsStore } from '@/infrastructure/google/driveSettingsStore';
import '@/ui/common/theme.css';
import { App } from '@/ui/app/App/App';

// Public: Google shows the client ID to every browser that signs in. It is not a secret.
const GOOGLE_CLIENT_ID = '660629386922-4hgftc2un52i4nnpub7fetdiln02e3ji.apps.googleusercontent.com';

const GOOGLE_ACCOUNT = gisGoogleAccount(GOOGLE_CLIENT_ID);
// Built once: it asks the account for the token at each call, so a new Sign-in reaches it.
const SETTINGS_STORE = driveSettingsStore(GOOGLE_ACCOUNT.accessToken);

const root = document.getElementById('root');
if (!root) {
    throw new Error('index.html has no #root element to draw the page in.');
}
createRoot(root).render(
    <StrictMode>
        <App account={GOOGLE_ACCOUNT} store={SETTINGS_STORE} catalog={parseFoodCatalog(foodCatalogFile)} />
    </StrictMode>,
);
