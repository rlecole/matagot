const MONTHS_TO_SIGN_IN_BY = 6;

// Google deletes the page's client after six months without a sign-in, so a day that the later month lacks
// moves back to that month's last day, never forward into the month after.
export const dateToSignInBy = (signedInAt: Date): Date => {
    const month = new Date(signedInAt.getFullYear(), signedInAt.getMonth() + MONTHS_TO_SIGN_IN_BY, 1);
    const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
    month.setDate(Math.min(signedInAt.getDate(), daysInMonth));
    return month;
};
