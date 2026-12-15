'use strict'

const HOUR = 60 * 60 * 1000
const DAY = 24 * HOUR
const FEE_PER_DAY = 0.25
const FEE_CAP = 20
const MAX_RENEWALS = 2

const loans = []

function toDate(iso) {
  return new Date(`${iso}T00:00:00Z`)
}

function toIso(date) {
  return date.toISOString().slice(0, 10)
}

function lend(memberId, title, today) {
  const loan = { id: `L${loans.length + 1}`, memberId, title, lent: today, due: toIso(new Date(toDate(today).getTime() + 14 * DAY)), renewals: 0, returned: false }
  loans.push(loan)
  return { ...loan }
}

function renew(loanId) {
  const loan = loans.find(l => l.id === loanId)
  if (!loan) throw new Error(`no loan ${loanId}`)
  if (loan.returned) throw new Error('loan already returned')
  if (loan.renewals >= MAX_RENEWALS) throw new Error('renewal limit reached')
  loan.due = toIso(new Date(toDate(loan.due).getTime() + 7 * DAY))
  loan.renewals++
  return { ...loan }
}

function giveBack(loanId) {
  const loan = loans.find(l => l.id === loanId)
  if (!loan) throw new Error(`no loan ${loanId}`)
  loan.returned = true
  return { ...loan }
}

function lateFee(loan, today) {
  const late = Math.round((toDate(today) - toDate(loan.due)) / DAY)
  return late > 0 ? Math.min(late * FEE_PER_DAY, FEE_CAP) : 0
}

function all() {
  return loans.map(l => ({ ...l }))
}

function _reset() {
  loans.length = 0
}

module.exports = { lend, renew, giveBack, lateFee, all, _reset }
