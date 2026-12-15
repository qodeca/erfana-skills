const DAY = 86400000

export function daysBetween(start, end) {
  const a = new Date(start + 'T00:00:00Z')
  const b = new Date(end + 'T00:00:00Z')
  return Math.floor((b - a) / DAY)
}
