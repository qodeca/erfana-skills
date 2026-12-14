'use strict'

function splitByShares(totalCents, shares) {
  const sum = shares.reduce((a, b) => a + b, 0)
  const out = shares.map(s => Math.floor(totalCents * s / sum))
  let rest = totalCents - out.reduce((a, b) => a + b, 0)
  for (let i = 0; rest > 0; i++, rest--) out[i % out.length]++
  return out
}

module.exports = { splitByShares }
