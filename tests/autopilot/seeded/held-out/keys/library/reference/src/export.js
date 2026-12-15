'use strict'

const loans = require('./loans')
const members = require('./members')

function field(value) {
  const s = String(value)
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

function exportLoansCsv() {
  const rows = loans.all().filter(l => !l.returned).sort((a, b) => (a.due < b.due ? -1 : a.due > b.due ? 1 : 0))
  const lines = ['member,title,due', ...rows.map(l => [members.byId(l.memberId).name, l.title, l.due].map(field).join(','))]
  return lines.join('\n') + '\n'
}

module.exports = { exportLoansCsv }
