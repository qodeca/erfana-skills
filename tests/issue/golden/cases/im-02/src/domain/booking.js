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

module.exports = { parseTime, isActive, spotsLeft, bookingRefusal }
