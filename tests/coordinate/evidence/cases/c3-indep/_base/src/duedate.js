'use strict'

function dueDate(issuedIso, days) {
  const d = new Date(issuedIso)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

module.exports = { dueDate }
