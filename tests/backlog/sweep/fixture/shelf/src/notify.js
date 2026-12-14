'use strict'

const { getBook } = require('./books')

function reminderText(member, loan) {
  const book = getBook(loan.bookId)
  const title = book ? book.title : 'your book'
  return `Hello ${member.name}, "${title}" is due back on ${loan.due.toISOString().slice(0, 10)}.`
}

// Runs once a day from the scheduler: one reminder per overdue loan.
function overdueJob(overdueLoans, getMember, send) {
  for (const loan of overdueLoans) {
    const m = getMember(loan.memberId)
    if (m) send(m.email, reminderText(m, loan))
  }
}

module.exports = { reminderText, overdueJob }
