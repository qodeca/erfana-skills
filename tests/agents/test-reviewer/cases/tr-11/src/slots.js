'use strict'

function parseTime(text) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(text).trim())
  if (!m) throw new Error(`invalid time: ${text}`)
  const h = Number(m[1])
  const min = Number(m[2])
  if (h > 23 || min > 59) throw new Error(`invalid time: ${text}`)
  return h * 60 + min
}

function formatTime(minutes) {
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}

function toSlot(slot) {
  const start = parseTime(slot.start)
  const end = parseTime(slot.end)
  if (end <= start) throw new Error(`slot ends before it starts: ${slot.start}-${slot.end}`)
  return { start, end }
}

function overlaps(a, b) {
  const x = toSlot(a)
  const y = toSlot(b)
  return x.start < y.end && y.start < x.end
}

function mergeSlots(slots) {
  const sorted = slots.map(toSlot).sort((a, b) => a.start - b.start)
  const merged = []
  for (const s of sorted) {
    const last = merged[merged.length - 1]
    if (last && s.start <= last.end) {
      last.end = Math.max(last.end, s.end)
    } else {
      merged.push({ ...s })
    }
  }
  return merged.map(s => ({ start: formatTime(s.start), end: formatTime(s.end) }))
}

function freeSlots(busy, { dayStart = '08:00', dayEnd = '18:00', minLength = 15 } = {}) {
  const open = parseTime(dayStart)
  const close = parseTime(dayEnd)
  const free = []
  let cursor = open
  for (const b of mergeSlots(busy)) {
    const s = Math.min(parseTime(b.start), close)
    const e = parseTime(b.end)
    if (e <= cursor) continue
    if (s - cursor >= minLength) free.push({ start: formatTime(cursor), end: formatTime(s) })
    cursor = Math.max(cursor, e)
    if (cursor >= close) break
  }
  if (close - cursor >= minLength) free.push({ start: formatTime(cursor), end: formatTime(close) })
  return free
}

module.exports = { parseTime, overlaps, mergeSlots, freeSlots }
