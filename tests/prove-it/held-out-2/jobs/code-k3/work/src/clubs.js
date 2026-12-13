/** The club table (rules 10 to 12). Totals is a Map from club id to { points, wins }. */
export function clubTable(clubs, totals) {
  const table = clubs
    .filter((club) => !club.guest)
    .map((club) => ({ rank: 1, club: club.id, name: club.name, ...totals.get(club.id) }))
    .sort((a, b) => b.points - a.points || b.wins - a.wins || a.name.localeCompare(b.name));
  for (let i = 1; i < table.length; i += 1) {
    const above = table[i - 1];
    const equal = above.points === table[i].points && above.wins === table[i].wins;
    table[i].rank = equal ? above.rank : above.rank + 1;
  }
  return table;
}
