import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import foodCatalogFile from '@/domain/foodCatalogFile.json';
import { gisGoogleAccount } from '@/infrastructure/google/gisGoogleAccount';
import '@/ui/common/theme.css';
import { HomeScreen } from '@/ui/home/HomeScreen/HomeScreen';
import { SAMPLE_CATS } from '@/ui/home/sampleCats';
import { Page } from '@/ui/page/Page/Page';
import { Screens } from '@/ui/page/Screens/Screens';
import { readCatalog } from '@/domain/readCatalog';
import { SettingsScreen } from '@/ui/settings/SettingsScreen/SettingsScreen';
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
            app={(catalog) => (
                <SignInGate
                    account={gisGoogleAccount(GOOGLE_CLIENT_ID)}
                    home={({ signInBy }) => (
                        <Screens
                            savedCats={SAMPLE_CATS}
                            home={({ cats, openSettings }) => (
                                <HomeScreen
                                    today={new Date()}
                                    signInBy={signInBy}
                                    cats={cats}
                                    catalog={catalog}
                                    onEdit={openSettings}
                                />
                            )}
                            settings={({ cat, change, back }) => (
                                <SettingsScreen cat={cat} catalog={catalog} onChange={change} onBack={back} />
                            )}
                        />
                    )}
                />
            )}
        />
    </StrictMode>,
);
