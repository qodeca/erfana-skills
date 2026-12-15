'use strict'

function isOpen(dateIso, closedDays) {
  return !closedDays.includes(new Date(dateIso).getUTCDay())
}

module.exports = { isOpen }
