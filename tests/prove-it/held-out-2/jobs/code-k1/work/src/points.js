import { finalRanking } from './ranking.js';

const POINTS = [20, 17, 16, 15, 14, 13, 12, 11, 9, 7, 6, 5, 4, 3, 2, 1];
const SCORERS_PER_CLUB = 2;

// Points are counted in tenths, so that sums stay exact.
function tenthsFor(swim, ranking) {
  const tied = ranking.filter((s) => s.time === swim.time).length;
  let sum = 0;
  for (let place = swim.place; place < swim.place + tied; place += 1) sum += POINTS[place - 1] ?? 0;
  return Math.floor((sum * 10) / tied);
}

// The clubs of the meet with their points, best first.
export function clubPoints(meet) {
  const totals = new Map(meet.swimmers.map((s) => [s.club, 0]));
  for (const event of meet.events) {
    const ranking = finalRanking(meet, event);
    const scorers = new Map();
    for (const swim of ranking) {
      const before = scorers.get(swim.club) ?? 0;
      if (before === SCORERS_PER_CLUB) continue;
      scorers.set(swim.club, before + 1);
      totals.set(swim.club, totals.get(swim.club) + tenthsFor(swim, ranking));
    }
  }
  return [...totals]
    .map(([club, tenths]) => ({ club, points: (tenths / 10).toFixed(1), tenths }))
    .sort((a, b) => b.tenths - a.tenths || a.club.localeCompare(b.club))
    .map(({ club, points }) => ({ club, points }));
}
