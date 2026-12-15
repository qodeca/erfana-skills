'use strict'

const { convert } = require('./rates')
const { setStatus } = require('./reports')

// Reports above this total (EUR cents) also need an approval from finance.
const FINANCE_THRESHOLD_CENTS = 100000

function eurCents(report) {
  return report.expenses.reduce((sum, e) => sum + Math.round(convert(e.amountCents, e.currency, 'EUR') * 100), 0)
}

// Which roles still have to approve this report, in order.
function requiredApprovals(report) {
  const needed = ['manager']
  if (eurCents(report) > FINANCE_THRESHOLD_CENTS) needed.push('finance')
  return needed
}

function pendingRoles(report) {
  const done = report.approvals.map(a => a.role)
  return requiredApprovals(report).filter(role => !done.includes(role))
}

// Records an approval. A manager approves first; finance approves after the
// manager when the report is above the threshold. The report is approved when
// no role is pending.
function approve(report, user, at = new Date().toISOString()) {
  if (report.status !== 'submitted') throw new Error('only a submitted report can be approved')
  if (report.owner === user.name) throw new Error('a report cannot be approved by its owner')
  const pending = pendingRoles(report)
  if (pending.length === 0) throw new Error('report is already fully approved')
  if (user.role !== pending[0]) throw new Error(`waiting for an approval from ${pending[0]}`)
  report.approvals.push({ by: user.name, role: user.role, at })
  if (pendingRoles(report).length === 0) setStatus(report, 'approved', user.name, at)
  return report
}

function reject(report, user, reason, at = new Date().toISOString()) {
  if (report.status !== 'submitted') throw new Error('only a submitted report can be rejected')
  if (!['manager', 'finance'].includes(user.role)) throw new Error('only a manager or finance can reject')
  if (typeof reason !== 'string' || reason.trim() === '') throw new Error('a rejection needs a reason')
  report.rejection = { by: user.name, reason: reason.trim(), at }
  setStatus(report, 'rejected', user.name, at)
  return report
}

module.exports = { approve, reject, requiredApprovals, pendingRoles, FINANCE_THRESHOLD_CENTS }
