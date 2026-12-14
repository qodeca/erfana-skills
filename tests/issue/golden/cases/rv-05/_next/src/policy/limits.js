'use strict'

const { convert } = require('../rates')

// Daily limits in EUR, per category, from the travel policy.
const DAILY_LIMITS_EUR = { meal: 60, hotel: 180 }

// Groups expenses of one category by calendar day ("YYYY-MM-DD").
function groupByDay(expenses, category) {
  const days = new Map()
  for (const e of expenses) {
    if (e.category !== category) continue
    const day = e.date.slice(0, 10)
    days.set(day, (days.get(day) || []).concat(e))
  }
  return days
}

// Days on which the expenses of a category add up to more than the daily
// limit. Exactly the limit is allowed.
function overLimitDays(report, category) {
  const limit = DAILY_LIMITS_EUR[category]
  if (limit === undefined) return []
  const out = []
  for (const [day, list] of groupByDay(report.expenses, category)) {
    const spent = list.reduce((sum, e) => sum + convert(e.amountCents, e.currency, 'EUR'), 0)
    if (spent > limit) out.push({ day, category, spentEur: Math.round(spent * 100) / 100, limitEur: limit })
  }
  return out.sort((a, b) => a.day.localeCompare(b.day))
}

function policyWarnings(report) {
  return Object.keys(DAILY_LIMITS_EUR).flatMap(category => overLimitDays(report, category))
}

module.exports = { overLimitDays, policyWarnings, groupByDay, DAILY_LIMITS_EUR }
