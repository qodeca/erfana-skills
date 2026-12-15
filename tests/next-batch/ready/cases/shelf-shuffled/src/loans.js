'use strict'

const { addDays, daysBetween } = require('./dates')

function dueDate(loan) {
  return addDays(loan.out, 14)
}

function fine(loan, returned) {
  const late = daysBetween(dueDate(loan), returned)
  return late > 0 ? late * 0.2 : 0
}

module.exports = { dueDate, fine }
