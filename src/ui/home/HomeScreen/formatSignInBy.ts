export const formatSignInBy = (day: Date): string =>
    day.toLocaleDateString('en', { day: 'numeric', month: 'long', year: 'numeric' });
