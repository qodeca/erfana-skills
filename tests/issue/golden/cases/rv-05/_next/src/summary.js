'use strict'

const { formatCents } = require('./money')
const { total, CATEGORIES } = require('./reports')
const { pendingRoles } = require('./approvals')
const { policyWarnings } = require('./policy/limits')
const { rate } = require('./rates')

// EUR cents per category, rounded per expense the same way total() rounds.
function byCategory(report) {
  const out = Object.fromEntries(CATEGORIES.map(c => [c, 0]))
  for (const e of report.expenses) out[e.category] += Math.round(e.amountCents * rate(e.currency, 'EUR'))
  return out
}

function dateRange(report) {
  if (report.expenses.length === 0) return null
  const dates = report.expenses.map(e => e.date).sort()
  return { from: dates[0], to: dates[dates.length - 1] }
}

// What the approver sees at the top of a report.
function summary(report) {
  const cats = byCategory(report)
  return {
    title: report.title,
    owner: report.owner,
    status: report.status,
    totalEur: formatCents(total(report)),
    categories: Object.fromEntries(Object.entries(cats).filter(([, v]) => v !== 0).map(([k, v]) => [k, formatCents(v)])),
    dates: dateRange(report),
    waitingFor: report.status === 'submitted' ? pendingRoles(report) : [],
    warnings: policyWarnings(report).map(w => `${w.category} on ${w.day}: ${w.spentEur} EUR (limit ${w.limitEur})`)
  }
}

// One line per report for the finance overview.
function overviewLine(report) {
  const s = summary(report)
  const range = s.dates ? `${s.dates.from}..${s.dates.to}` : 'no expenses'
  return [s.owner, s.title, s.status, s.totalEur, range, s.warnings.length].join(' | ')
}

module.exports = { summary, byCategory, dateRange, overviewLine }
