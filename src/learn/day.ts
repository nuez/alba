/** Local calendar day number: changes at her midnight, not 24 h after the last session. */
export const dayNumber = (t: number): number => Math.floor((t - new Date(t).getTimezoneOffset() * 60_000) / 86_400_000);
