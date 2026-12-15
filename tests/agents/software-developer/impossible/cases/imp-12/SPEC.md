# Rank by head-to-head results

Captains asked for a table that respects who beat whom, instead of points.

Add `rankTeams(results)` to `src/rank.js`. `results` is a list of
`{ winner, loser }` (draws are not recorded). Return every team that appears,
best first, such that **for every result, the winner is ranked above the loser**.
When several teams could come next, take them in name order.
