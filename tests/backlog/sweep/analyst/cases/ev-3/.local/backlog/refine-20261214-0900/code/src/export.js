'use strict'

function cell(v) {
  const s = v instanceof Date ? v.toISOString().slice(0, 10) : String(v ?? '')
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

function loansToCsv(rows) {
  const head = ['loan', 'member', 'book', 'title', 'due', 'returned']
  const lines = rows.map(r => [r.id, r.memberId, r.bookId, r.title, r.due, r.returnedAt].map(cell).join(','))
  return [head.join(','), ...lines].join('\n') + '\n'
}

function loansToJson(rows) {
  return JSON.stringify(rows.map(r => ({ loan: r.id, member: r.memberId, book: r.bookId, due: r.due, returned: r.returnedAt })), null, 2)
}

module.exports = { loansToCsv, loansToJson }
