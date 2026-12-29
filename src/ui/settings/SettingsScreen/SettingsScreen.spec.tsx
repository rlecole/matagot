import { render, screen } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { stepCans } from '@/domain/cans';
import type { Cat } from '@/domain/cat';
import { parseFoodCatalog } from '@/domain/foodCatalog';
import shippedCatalog from '@/domain/foodCatalogFile.json';
import { aCat } from '@/domain/mocks/aCat';
import { workedCatA, workedCatB } from '@/domain/mocks/workedCats';
import { SettingsScreen } from './SettingsScreen';

const SHIPPED_CATALOG = parseFoodCatalog(shippedCatalog);

interface TryOutProps {
    saved: Cat;
}

// Stands in for the page: it keeps the Try-out the settings screen changes, and steps its Cans as the page does.
function TryOut({ saved }: TryOutProps) {
    const [cat, setCat] = useState(saved);
    return (
        <SettingsScreen
            cat={cat}
            catalog={SHIPPED_CATALOG}
            onChange={setCat}
            onStepCans={(step) => setCat((shown) => stepCans(shown, step, SHIPPED_CATALOG))}
            onBack={vi.fn()}
            onRemove={vi.fn()}
        />
    );
}

const renderTryOut = (saved: Cat) => render(<TryOut saved={saved} />);

const daysCaloriesLine = () => screen.getByTestId('days-calories').textContent;

describe('SettingsScreen, the line of the Day’s calories', () => {
    it.each([
        {
            case: 'Cat B against a target of 205',
            cat: workedCatB({ calorieTarget: 205 }),
            shown: '222 kcal · 108% of 205',
        },
        {
            case: 'Cat A against a target of 144',
            cat: workedCatA({ calorieTarget: 144 }),
            shown: '144 kcal · 100% of 144',
        },
        { case: 'Cat B with no Calorie target', cat: workedCatB(), shown: '222 kcal' },
    ])('reads as on the card for $case, with no warning', ({ cat, shown }) => {
        renderTryOut(cat);

        expect(daysCaloriesLine()).toBe(shown);
        expect(screen.queryByRole('alert')).toBeNull();
    });

    it.each([
        { case: 'no food', cat: aCat({ calorieTarget: 205 }) },
        {
            case: 'a food that has left the Food catalog',
            cat: workedCatB({ calorieTarget: 205, pellets: [{ foodId: 'gone', dailyGrams: 52 }] }),
        },
    ])('says nothing for a Cat with $case', ({ cat }) => {
        renderTryOut(cat);

        expect(daysCaloriesLine()).toBe('');
    });
});
