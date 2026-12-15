'use strict'

const UNIT_MINUTES = { m: 1, h: 60, d: 24 * 60 }

// "15m" -> 15, "2h" -> 120, "1d" -> 1440 (minutes). The settings screen shows
// and stores intervals in minutes, so seconds are no longer accepted.
function parseInterval(text) {
  const m = /^([1-9][0-9]*)([mhd])$/.exec(String(text).trim())
  if (!m) throw new SyntaxError(`not an interval: ${text}`)
  return Number(m[1]) * UNIT_MINUTES[m[2]]
}

// 90 -> "1h30m", for the settings screen.
function formatMinutes(minutes) {
  if (!Number.isInteger(minutes) || minutes < 1) throw new RangeError('minutes must be a positive whole number')
  const d = Math.floor(minutes / 1440)
  const h = Math.floor((minutes % 1440) / 60)
  const m = minutes % 60
  return [d && `${d}d`, h && `${h}h`, m && `${m}m`].filter(Boolean).join('')
}

module.exports = { parseInterval, formatMinutes }
