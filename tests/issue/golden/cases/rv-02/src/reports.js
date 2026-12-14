'use strict'

const { toCents } = require('./money')
const { convert } = require('./rates')

const CATEGORIES = ['travel', 'hotel', 'meal', 'other']

function createReport(owner, title) {
  return { owner: owner.name, title, status: 'draft', expenses: [] }
}

function addExpense(report, { amount, currency, category, date }) {
  if (report.status !== 'draft') throw new Error('only a draft report can change')
  if (!CATEGORIES.includes(category)) throw new RangeError(`unknown category ${category}`)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new TypeError('date must be YYYY-MM-DD')
  const expense = { amountCents: toCents(amount), currency, category, date }
  report.expenses.push(expense)
  return expense
}

// Report total in EUR cents.
function total(report) {
  return report.expenses.reduce((sum, e) => sum + convert(e.amountCents, e.currency, 'EUR'), 0)
}

module.exports = { createReport, addExpense, total, CATEGORIES }
