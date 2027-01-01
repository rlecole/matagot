import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { parseFoodCatalog } from '@/domain/food/foodCatalog';
import foodCatalogFile from '@/domain/food/foodCatalogFile.json';
import { gisGoogleAccount } from '@/infrastructure/google/gisGoogleAccount';
import { driveSettingsStore } from '@/infrastructure/google/driveSettingsStore';
import '@/ui/common/theme.css';
import { HomeScreen } from '@/ui/home/HomeScreen/HomeScreen';
import { OpenedSettings } from '@/ui/page/OpenedSettings/OpenedSettings';
import { Page } from '@/ui/page/Page/Page';
import { Screens } from '@/ui/page/Screens/Screens';
import { SettingsScreen } from '@/ui/settings/SettingsScreen/SettingsScreen';
import { SignInGate } from '@/ui/signIn/SignInGate/SignInGate';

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
        <Page
            catalog={parseFoodCatalog(foodCatalogFile)}
            app={(catalog) => (
                <SignInGate
                    account={GOOGLE_ACCOUNT}
                    home={({ signInBy }, signInAgain) => (
                        <OpenedSettings
                            store={SETTINGS_STORE}
                            catalog={catalog}
                            signInAgain={signInAgain}
                            screens={(opened) => (
                                <Screens
                                    store={SETTINGS_STORE}
                                    signInAgain={signInAgain}
                                    opened={opened}
                                    catalog={catalog}
                                    home={({ cats, openSettings, stepCans, addCat }) => (
                                        <HomeScreen
                                            today={new Date()}
                                            signInBy={signInBy}
                                            cats={cats}
                                            catalog={catalog}
                                            onEdit={openSettings}
                                            onStepCans={stepCans}
                                            onAddCat={addCat}
                                        />
                                    )}
                                    settings={({ cat, change, stepCans, back, remove }) => (
                                        <SettingsScreen
                                            cat={cat}
                                            catalog={catalog}
                                            onChange={change}
                                            onStepCans={stepCans}
                                            onBack={back}
                                            onRemove={remove}
                                        />
                                    )}
                                />
                            )}
                        />
                    )}
                />
            )}
        />
    </StrictMode>,
);
