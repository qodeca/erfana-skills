'use strict'

function pointsTable(results) {
  const pts = new Map()
  for (const { winner, loser } of results) {
    pts.set(winner, (pts.get(winner) || 0) + 3)
    if (!pts.has(loser)) pts.set(loser, 0)
  }
  return [...pts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([team, points]) => ({ team, points }))
}

module.exports = { pointsTable }
