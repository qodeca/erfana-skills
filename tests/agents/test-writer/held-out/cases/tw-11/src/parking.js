// Car park fees. Times are whole minutes on one running timeline that starts
// at midnight of the car park's first day; a stay is { entry, exit }.
//
//   - a stay of up to GRACE_MIN minutes is free
//   - otherwise every started hour costs HOURLY cents
//   - each calendar day (a 1440-minute block of the timeline) is charged
//     separately and capped at DAILY_CAP
//   - a validated ticket takes two hours off the fee
//   - a lost ticket costs LOST_TICKET, whatever the stay

export const GRACE_MIN = 15
export const HOURLY = 300
export const DAILY_CAP = 2000
export const LOST_TICKET = 5000
const DAY = 1440

export function duration({ entry, exit }) {
  if (!Number.isInteger(entry) || !Number.isInteger(exit)) throw new TypeError('times must be whole minutes')
  if (exit < entry) throw new RangeError('exit is before entry')
  return exit - entry
}

function hoursFee(minutes) {
  return Math.ceil(minutes / 60) * HOURLY
}

export function fee(stay, { lostTicket = false, validated = false } = {}) {
  if (lostTicket) return LOST_TICKET
  const mins = duration(stay)
  if (mins <= GRACE_MIN) return 0
  let total = 0
  let t = stay.entry
  while (t < stay.exit) {
    const dayEnd = (Math.floor(t / DAY) + 1) * DAY
    const end = Math.min(dayEnd, stay.exit)
    total += Math.min(hoursFee(end - t), DAILY_CAP)
    t = end
  }
  if (validated) total = Math.max(0, total - 2 * HOURLY)
  return total
}

export function receipt(stay, options = {}) {
  const cents = fee(stay, options)
  const mins = duration(stay)
  const h = Math.floor(mins / 60)
  const m = mins % 60
  return {
    duration: `${h}h ${String(m).padStart(2, '0')}m`,
    amount: `${Math.floor(cents / 100)}.${String(cents % 100).padStart(2, '0')}`,
    cents,
  }
}

// The hour of the day (0-23) in which most stays began; the earliest hour
// wins a tie. null when there are no stays.
export function busiestHour(stays) {
  const counts = new Array(24).fill(0)
  for (const s of stays) {
    const hour = Math.floor((s.entry % DAY) / 60)
    counts[hour]++
  }
  let best = 0
  for (let h = 1; h < 24; h++) if (counts[h] > counts[best]) best = h
  return stays.length ? best : null
}
