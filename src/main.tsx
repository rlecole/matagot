import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import foodCatalogFile from '@/domain/foodCatalogFile.json';
import { Page } from '@/ui/page/Page/Page';

const root = document.getElementById('root');
if (!root) {
    throw new Error('index.html has no #root element to draw the page in.');
}
createRoot(root).render(
    <StrictMode>
        <Page catalogFile={foodCatalogFile} />
    </StrictMode>,
);
