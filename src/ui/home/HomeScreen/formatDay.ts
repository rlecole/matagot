export const formatDay = (day: Date): string =>
    day.toLocaleDateString('en', { weekday: 'long', day: 'numeric', month: 'long' });
