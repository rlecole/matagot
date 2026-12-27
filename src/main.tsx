import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import foodCatalogFile from '@/domain/foodCatalogFile.json';
import '@/ui/common/theme.css';
import { HomeScreen } from '@/ui/home/HomeScreen/HomeScreen';
import { SAMPLE_CATS } from '@/ui/home/sampleCats';
import { Page } from '@/ui/page/Page/Page';
import { readCatalog } from '@/domain/readCatalog';
import { SignInGate } from '@/ui/signIn/SignInGate/SignInGate';

const root = document.getElementById('root');
if (!root) {
    throw new Error('index.html has no #root element to draw the page in.');
}
createRoot(root).render(
    <StrictMode>
        <Page
            catalog={readCatalog(foodCatalogFile)}
            app={(catalog) => (
                <SignInGate home={<HomeScreen today={new Date()} cats={SAMPLE_CATS} catalog={catalog} />} />
            )}
        />
    </StrictMode>,
);
