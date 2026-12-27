import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { Cat } from '@/domain/cat';
import { aCat } from '@/domain/mocks/aCat';
import { parseFoodCatalog } from '@/domain/foodCatalog';
import shippedCatalog from '@/domain/foodCatalogFile.json';
import { aFood } from '@/domain/mocks/aFood';
import { SAMPLE_CATS } from '../sampleCats';
import { CatCard } from './CatCard';

// One quarter-Can of either Wet food makes 25% of its Program at 11 lb, low activity.
const quarterIsAQuarter = { columns: 'activity', rows: [{ lb: 11, grams: { low: 85 } }] } as const;
const CATALOG = [
    aFood({ id: 'pellets', name: 'Some Pellets' }),
    aFood({ id: 'wet-food', kind: 'wet', canGrams: 85, guide: quarterIsAQuarter }),
    aFood({ id: 'other-wet-food', kind: 'wet', canGrams: 85, guide: quarterIsAQuarter }),
];

const PELLETS = [{ foodId: 'pellets', share: 100 }];
const wetFood = (foodId: string, eveningQuarterCans: number): Cat['wetFoods'][number] => ({
    foodId,
    morningQuarterCans: 0,
    eveningQuarterCans,
});

const renderCard = (cat: Cat) => render(<CatCard cat={cat} position={0} catalog={CATALOG} />);

const amountsAt = (meal: 'Morning' | 'Evening') =>
    within(screen.getByRole('region', { name: meal }))
        .getAllByRole('listitem')
        .map(({ textContent }) => textContent);

describe('CatCard', () => {
    it("shows the Cat's initial, its name and what its Ration is based on", () => {
        renderCard(aCat({ name: 'bella', portionSize: 80, referenceWeightLb: 11, activityLevel: 'low' }));

        const card = screen.getByRole('article', { name: 'bella' });
        expect(within(card).getByTestId('initial').textContent).toBe('B');
        const basis = within(card).getByTestId('basis').textContent;
        expect(basis).toContain('80%');
        expect(basis).toContain('11 lb');
        expect(basis).toContain('low');
    });

    it('shows a Morning and an Evening tile, and no line, for a day within target', () => {
        renderCard(aCat({ portionSize: 80, pellets: PELLETS, wetFoods: [wetFood('wet-food', 2)] }));

        expect(screen.getByRole('region', { name: 'Morning' })).toBeDefined();
        expect(screen.getByRole('region', { name: 'Evening' })).toBeDefined();
        expect(screen.queryByRole('alert')).toBeNull();
        expect(screen.queryByRole('status')).toBeNull();
    });

    it("warns with the Day's percentage against the Portion size when the day is Over target", () => {
        renderCard(aCat({ portionSize: 80, pellets: PELLETS, wetFoods: [wetFood('wet-food', 4)] }));

        expect(screen.getByRole('alert').textContent).toMatch(/100%.*80%/);
    });

    it("gives the Day's percentage and the Nearest Can count for a Cat with no Pellets and one Wet food", () => {
        renderCard(aCat({ portionSize: 80, wetFoods: [wetFood('wet-food', 2)] }));

        const line = screen.getByRole('status').textContent;
        expect(line).toMatch(/50%.*80%/);
        expect(line).toMatch(/¾ can a day.*75%/);
    });

    it("gives the Day's percentage once when the Nearest Can count is what is set", () => {
        renderCard(aCat({ portionSize: 80, wetFoods: [wetFood('wet-food', 3)] }));

        expect(screen.getByRole('status').textContent.match(/75%/g)).toHaveLength(1);
    });

    it('gives no Nearest Can count for a Cat with no Pellets and two Wet foods', () => {
        renderCard(aCat({ portionSize: 80, wetFoods: [wetFood('wet-food', 1), wetFood('other-wet-food', 1)] }));

        const line = screen.getByRole('status').textContent;
        expect(line).toMatch(/50%.*80%/);
        expect(line).not.toMatch(/a day/);
    });

    it('says no food is chosen yet, with no tiles, for a Cat with no food', () => {
        renderCard(aCat({ pellets: [], wetFoods: [] }));

        expect(screen.getByRole('status')).toBeDefined();
        expect(screen.queryByRole('region')).toBeNull();
    });

    it('shows the problem, naming the food, and no Ration when a food no longer fits the Food catalog', () => {
        renderCard(aCat({ referenceWeightLb: 13, pellets: PELLETS }));

        expect(screen.getByRole('alert').textContent).toMatch(/Some Pellets/);
        expect(screen.queryByRole('region')).toBeNull();
    });

    it.each([
        {
            name: 'Cat A',
            morning: ['18 g Pellets Digestive Care'],
            evening: ['12 g Pellets Digestive Care', '½ can Wet food Digestive Care Loaf in Sauce'],
        },
        {
            name: 'Cat B',
            morning: ['31 g Pellets Appetite Control Care'],
            evening: [
                '21 g Pellets Appetite Control Care',
                '1 can Wet food Satiety Support Weight Management Thin Slices in Gravy',
            ],
        },
    ])("serves the sample $name today's Ration from the shipped catalog", ({ name, morning, evening }) => {
        const cat = SAMPLE_CATS.find((sample) => sample.name === name);
        if (cat === undefined) {
            throw new Error(`No sample Cat named ${name}.`);
        }

        render(<CatCard cat={cat} position={0} catalog={parseFoodCatalog(shippedCatalog)} />);

        expect(amountsAt('Morning')).toEqual(morning);
        expect(amountsAt('Evening')).toEqual(evening);
    });
});
