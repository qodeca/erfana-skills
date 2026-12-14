'use strict'

const loans = require('./loans')
const members = require('./members')

function exportLoansCsv() {
  const rows = loans.all().filter(l => !l.returned)
  return rows.map(l => `${l.title};${l.due};${members.byId(l.memberId).name}`).join('\n')
}

module.exports = { exportLoansCsv }
