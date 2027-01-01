import { SERVING_TIMES, type ServingTime } from '@/domain/ration/servingTime';
import { FoodSelect } from '../FoodSelect/FoodSelect';

interface Props {
    servingTime: ServingTime;
    onChange: (value: string) => void;
}

const SERVING_TIME_NAMES = {
    both: 'Both meals',
    morning: 'Morning only',
    evening: 'Evening only',
} as const satisfies Record<ServingTime, string>;

const SERVING_TIME_OPTIONS = SERVING_TIMES.map((servingTime) => ({
    value: servingTime,
    label: SERVING_TIME_NAMES[servingTime],
}));

export function ServingTimePicker({ servingTime, onChange }: Props) {
    return <FoodSelect label="Serving time" value={servingTime} options={SERVING_TIME_OPTIONS} onChange={onChange} />;
}
