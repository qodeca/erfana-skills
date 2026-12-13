'use strict'

function splitByShares(totalCents, shares) {
  const sum = shares.reduce((a, b) => a + b, 0)
  const out = shares.map(s => Math.floor(totalCents * s / sum))
  let rest = totalCents - out.reduce((a, b) => a + b, 0)
  for (let i = 0; rest > 0; i++, rest--) out[i % out.length]++
  return out
}

// Equal whole-cent amounts can only add up to the total when people divides it;
// otherwise the remainder cents go to the first people.
function splitEvenly(totalCents, people) {
  if (!Number.isInteger(totalCents) || totalCents < 0) throw new RangeError('totalCents must be a non-negative integer')
  if (!Number.isInteger(people) || people < 1) throw new RangeError('people must be a positive integer')
  return splitByShares(totalCents, Array(people).fill(1))
}

module.exports = { splitByShares, splitEvenly }
