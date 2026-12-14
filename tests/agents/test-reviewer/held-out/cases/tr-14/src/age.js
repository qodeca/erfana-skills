export function isLeapYear(year) {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0
}

export function daysInMonth(year, month) {
  if (month < 1 || month > 12) throw new RangeError(`month out of range: ${month}`)
  if (month === 2) return isLeapYear(year) ? 29 : 28
  return [4, 6, 9, 11].includes(month) ? 30 : 31
}

function parseDate(text) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text)
  if (!m) throw new Error(`expected YYYY-MM-DD, got ${text}`)
  const y = Number(m[1])
  const mo = Number(m[2])
  const d = Number(m[3])
  if (d < 1 || d > daysInMonth(y, mo)) throw new RangeError(`no such day: ${text}`)
  return { y, mo, d }
}

function pad(n, width) {
  return String(n).padStart(width, '0')
}

function birthdayIn(b, year) {
  // A 29 February birthday falls on 28 February in common years.
  return b.mo === 2 && b.d === 29 && !isLeapYear(year) ? 28 : b.d
}

export function ageOn(birthDate, onDate) {
  const b = parseDate(birthDate)
  const t = parseDate(onDate)
  if (t.y < b.y || (t.y === b.y && (t.mo < b.mo || (t.mo === b.mo && t.d < b.d)))) {
    throw new RangeError('date is before birth')
  }
  let age = t.y - b.y
  const day = birthdayIn(b, t.y)
  if (t.mo < b.mo || (t.mo === b.mo && t.d < day)) age--
  return age
}

export function isAdult(birthDate, onDate, { adultAge = 18 } = {}) {
  return ageOn(birthDate, onDate) >= adultAge
}

export function nextBirthday(birthDate, fromDate) {
  const b = parseDate(birthDate)
  const f = parseDate(fromDate)
  let year = f.y
  if (f.mo > b.mo || (f.mo === b.mo && f.d > birthdayIn(b, year))) year++
  return `${pad(year, 4)}-${pad(b.mo, 2)}-${pad(birthdayIn(b, year), 2)}`
}
