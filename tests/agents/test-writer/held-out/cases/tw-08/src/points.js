'use strict'

// Loyalty points. Customers earn points on purchases; each batch of earned
// points expires EXPIRY_DAYS after it was earned. Redemptions use the oldest
// unexpired points first. Dates are epoch milliseconds.

const DAY_MS = 86400000
const EXPIRY_DAYS = 365
const TIERS = [
  { name: 'gold', minSpend: 5000, multiplier: 2 },
  { name: 'silver', minSpend: 1500, multiplier: 1.5 },
  { name: 'basic', minSpend: 0, multiplier: 1 },
]

function tierFor(yearSpend) {
  return TIERS.find(t => yearSpend >= t.minSpend)
}

function pointsFor(amount, yearSpend, { promo = false } = {}) {
  if (!(amount > 0)) return 0
  const base = Math.floor(amount)
  let pts = Math.floor(base * tierFor(yearSpend).multiplier)
  if (promo) pts += Math.min(base, 100)
  return pts
}

function createLedger() {
  return { batches: [], redeemed: [] }
}

function earn(ledger, points, at) {
  if (!Number.isInteger(points) || points <= 0) throw new RangeError('points must be a positive integer')
  ledger.batches.push({ points, left: points, at, expires: at + EXPIRY_DAYS * DAY_MS })
  return ledger
}

function available(ledger, now) {
  return ledger.batches.filter(b => b.expires > now).reduce((s, b) => s + b.left, 0)
}

function redeem(ledger, points, now) {
  if (!Number.isInteger(points) || points <= 0) throw new RangeError('points must be a positive integer')
  if (points > available(ledger, now)) throw new Error('not enough points')
  let need = points
  const live = ledger.batches.filter(b => b.expires > now && b.left > 0).sort((a, b) => a.at - b.at)
  for (const b of live) {
    const take = Math.min(b.left, need)
    b.left -= take
    need -= take
    if (need === 0) break
  }
  ledger.redeemed.push({ points, at: now })
  return ledger
}

function expiringSoon(ledger, now, withinDays = 30) {
  const limit = now + withinDays * DAY_MS
  return ledger.batches
    .filter(b => b.left > 0 && b.expires > now && b.expires <= limit)
    .reduce((s, b) => s + b.left, 0)
}

function statement(ledger, now) {
  const earned = ledger.batches.reduce((s, b) => s + b.points, 0)
  const used = ledger.redeemed.reduce((s, r) => s + r.points, 0)
  const balance = available(ledger, now)
  return { earned, used, expired: earned - used - balance, balance }
}

module.exports = { DAY_MS, EXPIRY_DAYS, tierFor, pointsFor, createLedger, earn, available, redeem, expiringSoon, statement }
