'use strict'

function isOpen(dateIso, closedDays) {
  return !closedDays.includes(new Date(dateIso).getUTCDay())
}

function rejectClosed(booking, closedDays) {
  if (!isOpen(booking.date, closedDays)) throw new Error('closed on ' + booking.date)
  return booking
}

module.exports = { isOpen, rejectClosed }
