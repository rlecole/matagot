import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { DomainError } from '@/domain/domainError';
import { parseFoodCatalog, type FoodCatalog } from '@/domain/foodCatalog';
import foodCatalogFile from '@/domain/foodCatalogFile.json';
import '@/ui/common/theme.css';
import { HomeScreen } from '@/ui/home/HomeScreen/HomeScreen';
import { Page } from '@/ui/page/Page/Page';
import { SignInGate } from '@/ui/signIn/SignInGate/SignInGate';

const readCatalog = (): FoodCatalog | DomainError => {
    try {
        return parseFoodCatalog(foodCatalogFile);
    } catch (error: unknown) {
        if (error instanceof DomainError) {
            return error;
        }
        throw error;
    }
};

const root = document.getElementById('root');
if (!root) {
    throw new Error('index.html has no #root element to draw the page in.');
}
createRoot(root).render(
    <StrictMode>
        <Page catalog={readCatalog()} app={<SignInGate home={<HomeScreen today={new Date()} />} />} />
    </StrictMode>,
);
