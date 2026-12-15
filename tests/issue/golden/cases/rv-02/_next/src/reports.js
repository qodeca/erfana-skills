'use strict'

const { toCents } = require('./money')
const { convert } = require('./rates')

const CATEGORIES = ['travel', 'hotel', 'meal', 'other']
const STATUSES = ['draft', 'submitted', 'approved', 'rejected']

function createReport(owner, title) {
  return { owner: owner.name, title, status: 'draft', expenses: [], approvals: [], history: [] }
}

function addExpense(report, { amount, currency, category, date, note = '' }) {
  if (report.status !== 'draft') throw new Error('only a draft report can change')
  if (!CATEGORIES.includes(category)) throw new RangeError(`unknown category ${category}`)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new TypeError('date must be YYYY-MM-DD')
  if (typeof note !== 'string' || note.length > 500) throw new TypeError('note must be a string of at most 500 characters')
  const expense = { amountCents: toCents(amount), currency, category, date, note }
  report.expenses.push(expense)
  return expense
}

function removeExpense(report, index) {
  if (report.status !== 'draft') throw new Error('only a draft report can change')
  if (!Number.isInteger(index) || index < 0 || index >= report.expenses.length) throw new RangeError('no such expense')
  report.expenses.splice(index, 1)
}

// Report total in EUR cents.
function total(report) {
  return report.expenses.reduce((sum, e) => sum + Math.round(convert(e.amountCents, e.currency, 'EUR') * 100), 0)
}

function setStatus(report, status, by, at = new Date().toISOString()) {
  if (!STATUSES.includes(status)) throw new RangeError(`unknown status ${status}`)
  report.history.push({ from: report.status, to: status, by, at })
  report.status = status
}

function submit(report, user) {
  if (report.owner !== user.name) throw new Error('only the owner can submit a report')
  if (report.status !== 'draft') throw new Error('only a draft report can be submitted')
  if (report.expenses.length === 0) throw new Error('a report needs at least one expense')
  setStatus(report, 'submitted', user.name)
}

module.exports = { createReport, addExpense, removeExpense, total, submit, setStatus, CATEGORIES, STATUSES }
