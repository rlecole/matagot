import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { parseFoodCatalog } from '@/domain/foodCatalog';
import foodCatalogFile from '@/domain/foodCatalogFile.json';

// An invalid catalog stops the page here, before any ration could be drawn from it.
parseFoodCatalog(foodCatalogFile);

const root = document.getElementById('root');
if (!root) {
    throw new Error('index.html has no #root element to draw the page in.');
}
createRoot(root).render(
    <StrictMode>
        <h1>Matagot</h1>
    </StrictMode>,
);
