import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import foodCatalogFile from '@/domain/foodCatalogFile.json';
import { gisGoogleAccount } from '@/infrastructure/google/gisGoogleAccount';
import '@/ui/common/theme.css';
import { HomeScreen } from '@/ui/home/HomeScreen/HomeScreen';
import { Page } from '@/ui/page/Page/Page';
import { readCatalog } from '@/domain/readCatalog';
import { SignInGate } from '@/ui/signIn/SignInGate/SignInGate';

// Public: Google shows the client ID to every browser that signs in. It is not a secret.
const GOOGLE_CLIENT_ID = '660629386922-4hgftc2un52i4nnpub7fetdiln02e3ji.apps.googleusercontent.com';

const root = document.getElementById('root');
if (!root) {
    throw new Error('index.html has no #root element to draw the page in.');
}
createRoot(root).render(
    <StrictMode>
        <Page
            catalog={readCatalog(foodCatalogFile)}
            app={
                <SignInGate
                    account={gisGoogleAccount(GOOGLE_CLIENT_ID)}
                    home={({ signInBy }) => <HomeScreen today={new Date()} signInBy={signInBy} />}
                />
            }
        />
    </StrictMode>,
);
