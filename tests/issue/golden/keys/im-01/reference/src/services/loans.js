'use strict'

const repo = require('../db/repo')
const { dueDateFor, canBorrow, renewalRefusal, renewed } = require('../domain/loan')

function fail(code) {
  const e = new Error(code)
  e.code = code
  return e
}

function borrow(memberId, bookId, today) {
  const member = repo.getMember(memberId)
  const book = repo.getBook(bookId)
  if (!member || !book) throw fail('not_found')
  if (!book.available) throw fail('unavailable')
  if (!canBorrow(member, repo.activeLoansFor(memberId))) throw fail('limit_reached')
  const loan = { id: repo.nextLoanId(), memberId, bookId, loanDate: today, dueDate: dueDateFor(today), renewals: 0, returned: false }
  repo.saveBook({ ...book, available: false })
  return repo.saveLoan(loan)
}

function loansForMember(memberId) {
  if (!repo.getMember(memberId)) throw fail('not_found')
  return repo.activeLoansFor(memberId)
}

function renewLoan(loanId, memberId, today) {
  const loan = repo.getLoan(loanId)
  if (!loan) throw fail('not_found')
  if (loan.memberId !== memberId) throw fail('forbidden')
  const refusal = renewalRefusal(loan, today)
  if (refusal) throw fail(refusal)
  return repo.saveLoan(renewed(loan))
}

module.exports = { borrow, loansForMember, renewLoan }
