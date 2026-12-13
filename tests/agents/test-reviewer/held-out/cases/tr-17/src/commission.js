'use strict'

const DEFAULT_TIERS = [
  { upTo: 10000, rate: 0.05 },
  { upTo: 50000, rate: 0.08 },
  { upTo: Infinity, rate: 0.12 }
]

const round2 = x => Math.round(x * 100) / 100

function validateTiers(tiers) {
  if (!Array.isArray(tiers) || tiers.length === 0) throw new Error('tiers must be a non-empty array')
  let prev = 0
  for (const t of tiers) {
    if (!(t.upTo > prev)) throw new Error('tier limits must increase')
    if (t.rate < 0 || t.rate > 1) throw new Error('tier rate must be between 0 and 1')
    prev = t.upTo
  }
  if (prev !== Infinity) throw new Error('last tier must be open-ended')
}

function commission(sales, { tiers = DEFAULT_TIERS, cap = null } = {}) {
  validateTiers(tiers)
  if (sales <= 0) return 0
  let total = 0
  let lower = 0
  for (const t of tiers) {
    if (sales <= lower) break
    const portion = Math.min(sales, t.upTo) - lower
    total += portion * t.rate
    lower = t.upTo
  }
  total = round2(total)
  return cap !== null && total > cap ? cap : total
}

function teamCommission(salesByRep, options) {
  const byRep = {}
  let sum = 0
  for (const [rep, sales] of Object.entries(salesByRep)) {
    const value = commission(sales, options)
    byRep[rep] = value
    sum += value
  }
  return { byRep, total: round2(sum) }
}

function quarterlyBonus(monthly, target, rate = 0.02) {
  if (!Array.isArray(monthly) || monthly.length !== 3) throw new Error('need sales for three months')
  const hitEveryMonth = monthly.every(m => m >= target)
  const total = monthly.reduce((a, b) => a + b, 0)
  return hitEveryMonth ? round2(total * rate) : 0
}

module.exports = { commission, teamCommission, quarterlyBonus }
