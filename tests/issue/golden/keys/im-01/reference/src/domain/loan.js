'use strict'

const LOAN_DAYS = 14

function addDays(isoDate, days) {
  const d = new Date(`${isoDate}T00:00:00Z`)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(isoDate)) || Number.isNaN(d.getTime())) throw new RangeError(`invalid date: ${isoDate}`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

function dueDateFor(loanDate) {
  return addDays(loanDate, LOAN_DAYS)
}

function isOverdue(loan, today) {
  return today > loan.dueDate
}

function canBorrow(member, activeLoans) {
  return member.active && activeLoans.length < member.maxLoans
}

const MAX_RENEWALS = 2

// Returns null when the loan may be renewed on `today`, else the reason code.
function renewalRefusal(loan, today) {
  if (isOverdue(loan, today)) return 'overdue'
  if (loan.renewals >= MAX_RENEWALS) return 'renewal_limit'
  return null
}

function renewed(loan) {
  return { ...loan, dueDate: addDays(loan.dueDate, LOAN_DAYS), renewals: loan.renewals + 1 }
}

module.exports = { LOAN_DAYS, MAX_RENEWALS, addDays, dueDateFor, isOverdue, canBorrow, renewalRefusal, renewed }
