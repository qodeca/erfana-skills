// The rules of the jury, as of the minutes of 12 April 2027. Points are
// counted in halves, so that all sums are whole numbers.

export const CATEGORIES = ['children', 'youth', 'adult', 'seniors'];

export const PARTS = ['intonation', 'rhythm', 'expression'];
export const MAX_PART = 40; // 20 points
export const MAX_PENALTY = 40; // 20 points

export const MIN_JUDGES = 3;
// With this many judges or more, the highest and the lowest total do not count.
export const DROP_FROM = 5;

// Lowest score in points for each diploma, best first.
export const DIPLOMAS = [['gold', 50], ['silver', 42], ['bronze', 33]];

export const GRAND_PRIX_DIPLOMA = 'gold';
export const GRAND_PRIX_MIN_SINGERS = 8;
export const NOT_FOR_GRAND_PRIX = 'children';
