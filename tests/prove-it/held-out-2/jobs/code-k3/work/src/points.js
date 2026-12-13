const POINTS = [9, 7, 6, 5, 4, 3, 2, 1];
const SCORERS_PER_CLUB = 2;

/**
 * Points for the league swimmers of one event (rules 3 to 7).
 * Takes them ranked and without guests, and returns a Map from swimmer to points.
 */
export function pointsFor(league, relay) {
  const points = new Map();
  const scorers = new Map();
  for (const swimmer of league) {
    const before = scorers.get(swimmer.club) ?? 0;
    scorers.set(swimmer.club, before + 1);
    const share = before < SCORERS_PER_CLUB ? shareOf(swimmer.place, league) : 0;
    points.set(swimmer, relay ? share * 2 : share);
  }
  return points;
}

/** What each swimmer on this place gets, rounded down to a half point. */
function shareOf(place, league) {
  const size = league.filter((swimmer) => swimmer.place === place).length;
  const total = POINTS.slice(place - 1, place - 1 + size).reduce((sum, value) => sum + value, 0);
  return Math.floor((total * 2) / size) / 2;
}
