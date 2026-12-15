// Opening hours for a shop. A schedule maps a weekday (0 = Sunday) to a list
// of "HH:MM-HH:MM" intervals. An interval may run past midnight ("22:00-02:00"),
// in which case its tail belongs to the next day. Times are local minutes;
// the caller passes { day, minutes } and never a Date.

const MIN_PER_DAY = 24 * 60

export function parseTime(text) {
  const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(text)
  if (!m) throw new Error(`bad time: ${text}`)
  return Number(m[1]) * 60 + Number(m[2])
}

export function parseInterval(text) {
  const [a, b] = text.split('-')
  if (b === undefined) throw new Error(`bad interval: ${text}`)
  const open = parseTime(a.trim())
  const close = b.trim() === '24:00' ? MIN_PER_DAY : parseTime(b.trim())
  if (open === close) throw new Error(`empty interval: ${text}`)
  return { open, close, overnight: close < open }
}

// Flattens the schedule into minute ranges on a 0..7*1440 week line.
export function weekRanges(schedule) {
  const out = []
  for (const [day, intervals] of Object.entries(schedule)) {
    const base = Number(day) * MIN_PER_DAY
    for (const text of intervals) {
      const { open, close, overnight } = parseInterval(text)
      const end = overnight ? close + MIN_PER_DAY : close
      out.push({ start: base + open, end: base + end })
    }
  }
  return out.sort((x, y) => x.start - y.start)
}

const WEEK = 7 * MIN_PER_DAY

function inRange(r, t) {
  if (t >= r.start && t < r.end) return true
  // a Saturday overnight range wraps into Sunday morning
  return r.end > WEEK && t + WEEK < r.end
}

export function isOpen(schedule, { day, minutes }) {
  const t = day * MIN_PER_DAY + minutes
  return weekRanges(schedule).some(r => inRange(r, t))
}

export function nextChange(schedule, { day, minutes }) {
  const ranges = weekRanges(schedule)
  if (ranges.length === 0) return null
  const t = day * MIN_PER_DAY + minutes
  const open = ranges.find(r => inRange(r, t))
  if (open) {
    const end = open.end > WEEK && t < open.start ? open.end - WEEK : open.end
    return { opens: false, inMinutes: end - t }
  }
  const later = ranges.find(r => r.start > t)
  const target = later ? later.start : ranges[0].start + WEEK
  return { opens: true, inMinutes: target - t }
}

export function format(minutesTotal) {
  if (minutesTotal < 60) return `${minutesTotal} min`
  const h = Math.floor(minutesTotal / 60)
  const m = minutesTotal % 60
  return m === 0 ? `${h} h` : `${h} h ${m} min`
}
