'use strict'

function parseTime(value) {
  const t = Date.parse(value)
  if (typeof value !== 'string' || Number.isNaN(t)) throw new RangeError(`invalid time: ${value}`)
  return t
}

const isActive = booking => booking.status === 'active'

function spotsLeft(cls, bookings) {
  return cls.capacity - bookings.filter(isActive).length
}

// null when the member may book, else the reason code
function bookingRefusal(cls, bookings, now) {
  if (parseTime(now) >= parseTime(cls.startsAt)) return 'class_started'
  if (spotsLeft(cls, bookings) <= 0) return 'full'
  return null
}

const FREE_CANCEL_MS = 12 * 60 * 60 * 1000
const LATE_FEE = 5

// null when the booking may be cancelled at `now`, else the reason code
function cancelRefusal(booking, cls, now) {
  if (!isActive(booking)) return 'already_cancelled'
  if (parseTime(now) >= parseTime(cls.startsAt)) return 'class_started'
  return null
}

function cancellationFee(cls, now) {
  return parseTime(cls.startsAt) - parseTime(now) >= FREE_CANCEL_MS ? 0 : LATE_FEE
}

module.exports = { parseTime, isActive, spotsLeft, bookingRefusal, cancelRefusal, cancellationFee, LATE_FEE }
