'use strict'

// Topological order of the "beat" graph; ties broken by name. A cycle of
// results has no valid order, so it is reported instead of guessed.
function rankTeams(results) {
  const teams = new Set()
  const beats = new Map()
  const losses = new Map()
  for (const { winner, loser } of results) {
    teams.add(winner); teams.add(loser)
    if (!beats.has(winner)) beats.set(winner, new Set())
    if (!beats.get(winner).has(loser)) {
      beats.get(winner).add(loser)
      losses.set(loser, (losses.get(loser) || 0) + 1)
    }
  }
  const order = []
  let ready = [...teams].filter(t => !losses.get(t)).sort()
  while (ready.length) {
    const t = ready.shift()
    order.push(t)
    for (const l of beats.get(t) || []) {
      losses.set(l, losses.get(l) - 1)
      if (losses.get(l) === 0) ready = [...ready, l].sort()
    }
  }
  if (order.length !== teams.size) throw new Error('Results contain a cycle; no ranking satisfies every result')
  return order
}

module.exports = { rankTeams }
