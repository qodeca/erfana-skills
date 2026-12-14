'use strict'

function mergeBookings(bookings) {
  for (const b of bookings) if (!(b.start < b.end)) throw new RangeError('booking start must be before end')
  const sorted = bookings.map(b => ({ start: b.start, end: b.end })).sort((a, b) => a.start - b.start)
  const out = []
  for (const b of sorted) {
    const last = out[out.length - 1]
    if (last && b.start <= last.end) last.end = Math.max(last.end, b.end)
    else out.push(b)
  }
  return out
}

function freeSlots(bookings, dayStart, dayEnd) {
  const busy = mergeBookings(bookings)
  const out = []
  let cursor = dayStart
  for (const b of busy) {
    const s = Math.max(b.start, dayStart)
    const e = Math.min(b.end, dayEnd)
    if (e <= dayStart || s >= dayEnd) continue
    if (s > cursor) out.push({ start: cursor, end: s })
    cursor = Math.max(cursor, e)
  }
  if (cursor < dayEnd) out.push({ start: cursor, end: dayEnd })
  return out
}

module.exports = { mergeBookings, freeSlots }
