import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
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

const retype = async (name: string, text: string) => {
    const field = screen.getByRole('textbox', { name });
    await userEvent.clear(field);
    if (text !== '') {
        await userEvent.type(field, text);
    }
};

// Cat B's Day: 52 g of Appetite Control Care at 3302 kcal/kg and one 85 g Can of Satiety Support at 590 kcal/kg.
const CAT_B_AT_205 = workedCatB({ calorieTarget: 205 });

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

    it.each([
        {
            case: 'grams typed',
            saved: CAT_B_AT_205,
            tryOut: () => retype('Daily grams of Appetite Control Care', '40'),
            // 132.1 kcal of Pellets and 50.2 kcal of Wet food.
            shown: '182 kcal · 89% of 205',
        },
        {
            case: 'a Can step',
            saved: CAT_B_AT_205,
            tryOut: () => userEvent.click(screen.getByRole('button', { name: 'More a day' })),
            // 48 g of Pellets, 158.5 kcal, and one and a quarter Cans, 62.7 kcal.
            shown: '221 kcal · 108% of 205',
        },
        {
            case: 'a food added',
            saved: aCat({ calorieTarget: 205 }),
            tryOut: () =>
                userEvent.selectOptions(screen.getByRole('combobox', { name: 'Add pellets' }), 'Appetite Control Care'),
            shown: '0 kcal · 0% of 205',
        },
        {
            case: 'a food removed',
            saved: CAT_B_AT_205,
            tryOut: () => userEvent.click(screen.getByRole('button', { name: /^Remove Satiety Support/ })),
            shown: '172 kcal · 84% of 205',
        },
        {
            case: 'a Calorie target typed',
            saved: workedCatB(),
            tryOut: () => retype('Calorie target', '205'),
            shown: '222 kcal · 108% of 205',
        },
        {
            case: 'the Calorie target changed',
            saved: CAT_B_AT_205,
            tryOut: () => retype('Calorie target', '225'),
            shown: '222 kcal · 99% of 225',
        },
        {
            case: 'the Calorie target cleared',
            saved: CAT_B_AT_205,
            tryOut: () => retype('Calorie target', ''),
            shown: '222 kcal',
        },
    ])('follows $case at once, before Save', async ({ saved, tryOut, shown }) => {
        renderTryOut(saved);

        await tryOut();

        expect(daysCaloriesLine()).toBe(shown);
    });
});
