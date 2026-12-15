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

function mergeBusy(intervals) {
  for (const [s, e] of intervals) if (e < s) throw new RangeError(`interval ends before it starts: ${s}-${e}`)
  const sorted = intervals.filter(([s, e]) => e > s).map(([s, e]) => [s, e]).sort((a, b) => a[0] - b[0])
  const out = []
  for (const iv of sorted) {
    const last = out[out.length - 1]
    if (last && iv[0] <= last[1]) last[1] = Math.max(last[1], iv[1])
    else out.push(iv)
  }
  return out
}

function freeSlots(busy, dayStart, dayEnd, minLength = 0) {
  if (dayEnd < dayStart) throw new RangeError('day ends before it starts')
  const merged = mergeBusy(busy)
  const out = []
  let cur = dayStart
  for (const [s, e] of merged) {
    if (e <= cur) continue
    if (s >= dayEnd) break
    if (s > cur) out.push([cur, s])
    cur = Math.max(cur, e)
  }
  if (cur < dayEnd) out.push([cur, dayEnd])
  return out.filter(([s, e]) => e - s > 0 && e - s >= minLength)
}

module.exports = { toMinutes, fromMinutes, mergeBusy, freeSlots }
