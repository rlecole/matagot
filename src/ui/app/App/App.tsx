import type { DomainError } from '@/domain/domainError';
import type { FoodCatalog } from '@/domain/food/foodCatalog';
import type { SettingsStore } from '@/use-cases/settings/settingsStore';
import type { GoogleAccount } from '@/use-cases/signIn/googleAccount';
import { HomeScreen } from '@/ui/home/HomeScreen/HomeScreen';
import { OpenedSettings } from '@/ui/page/OpenedSettings/OpenedSettings';
import { Page } from '@/ui/page/Page/Page';
import { Screens } from '@/ui/page/Screens/Screens';
import { SettingsScreen } from '@/ui/settings/SettingsScreen/SettingsScreen';
import { SignInGate } from '@/ui/signIn/SignInGate/SignInGate';

interface Props {
    account: GoogleAccount;
    store: SettingsStore;
    catalog: FoodCatalog | DomainError;
}

export function App({ account, store, catalog }: Props) {
    return (
        <Page
            catalog={catalog}
            app={(validCatalog) => (
                <SignInGate
                    account={account}
                    home={({ signInBy }, signInAgain) => (
                        <OpenedSettings
                            store={store}
                            catalog={validCatalog}
                            signInAgain={signInAgain}
                            screens={(opened) => (
                                <Screens
                                    store={store}
                                    signInAgain={signInAgain}
                                    opened={opened}
                                    catalog={validCatalog}
                                    home={(homeScreen) => (
                                        <HomeScreen
                                            {...homeScreen}
                                            today={new Date()}
                                            signInBy={signInBy}
                                            catalog={validCatalog}
                                        />
                                    )}
                                    settings={(settingsScreen) => (
                                        <SettingsScreen {...settingsScreen} catalog={validCatalog} />
                                    )}
                                />
                            )}
                        />
                    )}
                />
            )}
        />
    );
}
