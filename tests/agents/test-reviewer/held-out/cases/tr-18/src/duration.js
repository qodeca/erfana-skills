const UNITS = { w: 604800, d: 86400, h: 3600, m: 60, s: 1 }
const ORDER = ['w', 'd', 'h', 'm', 's']

export function parseDuration(text) {
  if (typeof text !== 'string') throw new TypeError('duration must be a string')
  const s = text.trim().toLowerCase().replace(/\s+/g, '')
  if (s === '') throw new Error('empty duration')
  if (/^\d+$/.test(s)) return Number(s)
  const re = /(\d+(?:\.\d+)?)([wdhms])/g
  let total = 0
  let consumed = 0
  let lastIndex = -1
  let m
  while ((m = re.exec(s)) !== null) {
    if (m.index !== consumed) throw new Error(`invalid duration: ${text}`)
    const idx = ORDER.indexOf(m[2])
    if (idx <= lastIndex) throw new Error(`units out of order in: ${text}`)
    lastIndex = idx
    total += Number(m[1]) * UNITS[m[2]]
    consumed = re.lastIndex
  }
  if (consumed !== s.length) throw new Error(`invalid duration: ${text}`)
  return Math.round(total)
}

export function formatDuration(seconds, { largest = 2 } = {}) {
  if (!Number.isFinite(seconds) || seconds < 0) throw new RangeError('seconds must be a non-negative number')
  let rest = Math.round(seconds)
  if (rest === 0) return '0s'
  const parts = []
  for (const u of ORDER) {
    const n = Math.floor(rest / UNITS[u])
    if (n > 0) {
      parts.push(`${n}${u}`)
      rest -= n * UNITS[u]
    }
    if (parts.length === largest) break
  }
  return parts.join(' ')
}
