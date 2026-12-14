'use strict'

// Date ranges for holiday-flat bookings. Dates are 'YYYY-MM-DD' strings in UTC.
// A stay runs from the check-in day up to, but not including, the check-out day.

const DAY_MS = 24 * 60 * 60 * 1000
const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/

function parseDay(text) {
  const m = ISO_DATE.exec(text)
  if (!m) throw new Error(`not a date: ${text}`)
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])]
  const t = Date.UTC(y, mo - 1, d)
  const back = new Date(t)
  if (back.getUTCMonth() !== mo - 1 || back.getUTCDate() !== d) {
    throw new Error(`no such day: ${text}`)
  }
  return t
}

function formatDay(t) {
  return new Date(t).toISOString().slice(0, 10)
}

function nights(stay) {
  const n = (parseDay(stay.checkOut) - parseDay(stay.checkIn)) / DAY_MS
  if (n < 1) throw new RangeError('check-out must be after check-in')
  return n
}

function overlaps(a, b) {
  return parseDay(a.checkIn) < parseDay(b.checkOut) && parseDay(b.checkIn) < parseDay(a.checkOut)
}

function mergeStays(stays) {
  const sorted = [...stays].sort((x, y) => parseDay(x.checkIn) - parseDay(y.checkIn))
  const out = []
  for (const s of sorted) {
    const last = out[out.length - 1]
    if (last && parseDay(s.checkIn) <= parseDay(last.checkOut)) {
      if (parseDay(s.checkOut) > parseDay(last.checkOut)) last.checkOut = s.checkOut
    } else {
      out.push({ checkIn: s.checkIn, checkOut: s.checkOut })
    }
  }
  return out
}

function freeGaps(stays, from, to, minNights = 2) {
  const busy = mergeStays(stays.filter(s => overlaps(s, { checkIn: from, checkOut: to })))
  const gaps = []
  let cursor = parseDay(from)
  const end = parseDay(to)
  for (const b of busy) {
    const start = Math.max(parseDay(b.checkIn), parseDay(from))
    if ((start - cursor) / DAY_MS >= minNights) {
      gaps.push({ checkIn: formatDay(cursor), checkOut: formatDay(start) })
    }
    cursor = Math.max(cursor, parseDay(b.checkOut))
  }
  if ((end - cursor) / DAY_MS >= minNights) {
    gaps.push({ checkIn: formatDay(cursor), checkOut: formatDay(end) })
  }
  return gaps
}

function nightlyRates(stay, { weekday, weekend }) {
  const rates = []
  for (let t = parseDay(stay.checkIn); t < parseDay(stay.checkOut); t += DAY_MS) {
    const dow = new Date(t).getUTCDay()
    rates.push({ date: formatDay(t), rate: dow === 5 || dow === 6 ? weekend : weekday })
  }
  return rates
}

module.exports = { parseDay, formatDay, nights, overlaps, mergeStays, freeGaps, nightlyRates }
