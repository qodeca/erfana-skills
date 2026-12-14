'use strict'

const { load } = require('./config')

const loans = []
const DAY = 24 * 60 * 60 * 1000

function openLoans(memberId) {
  return loans.filter(l => l.memberId === memberId && !l.returnedAt)
}

function borrow(memberId, bookId, today = new Date()) {
  const cfg = load()
  if (openLoans(memberId).length >= cfg.maxLoans) throw new Error(`loan limit of ${cfg.maxLoans} reached`)
  if (loans.some(l => l.bookId === bookId && !l.returnedAt)) throw new Error('book is on loan')
  const loan = { id: loans.length + 1, memberId, bookId, start: today, due: new Date(today.getTime() + cfg.loanDays * DAY), returnedAt: null }
  loans.push(loan)
  return loan
}

function returnBook(loanId, when = new Date()) {
  const loan = loans.find(l => l.id === loanId)
  if (!loan) throw new Error('no such loan')
  loan.returnedAt = when
  return { loan, fee: lateFee(daysLate(loan, when)) }
}

function daysLate(loan, when) {
  return Math.max(0, Math.floor((when - loan.due) / DAY))
}

function lateFee(days) {
  const cfg = load()
  return Math.min(cfg.feeCap, Math.round(days * cfg.feePerDay * 100) / 100)
}

function overdue(today = new Date()) {
  return loans.filter(l => !l.returnedAt && l.due < today)
}

const loansOf = memberId => loans.filter(l => l.memberId === memberId)

module.exports = { borrow, returnBook, lateFee, daysLate, overdue, openLoans, loansOf }
