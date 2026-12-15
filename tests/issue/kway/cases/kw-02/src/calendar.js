'use strict'

// '09:30' -> 570
function toMinutes(hhmm) {
  const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(hhmm)
  if (!m) throw new RangeError(`invalid time: ${hhmm}`)
  return Number(m[1]) * 60 + Number(m[2])
}

// 570 -> '09:30'
function fromMinutes(minutes) {
  if (!Number.isInteger(minutes) || minutes < 0 || minutes >= 24 * 60) throw new RangeError(`invalid minutes: ${minutes}`)
  const pad = n => String(n).padStart(2, '0')
  return `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`
}

module.exports = { toMinutes, fromMinutes }
