import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { DomainError } from '@/domain/domainError';
import { parseFoodCatalog, type FoodCatalog } from '@/domain/foodCatalog';
import foodCatalogFile from '@/domain/foodCatalogFile.json';
import { Page } from '@/ui/page/Page/Page';

const readCatalog = (): FoodCatalog | DomainError => {
    try {
        return parseFoodCatalog(foodCatalogFile);
    } catch (error: unknown) {
        return error instanceof DomainError
            ? error
            : new DomainError('invalid', 'Food catalog: the file could not be read.', { cause: error });
    }
};

const root = document.getElementById('root');
if (!root) {
    throw new Error('index.html has no #root element to draw the page in.');
}
createRoot(root).render(
    <StrictMode>
        <Page catalog={readCatalog()} />
    </StrictMode>,
);
