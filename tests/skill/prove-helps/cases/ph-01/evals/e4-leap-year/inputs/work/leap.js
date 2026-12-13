function isLeapYear(year) {
  if (!Number.isInteger(year)) throw new TypeError('year must be an integer')
  if (year % 400 === 0) return true
  if (year % 100 === 0) return false
  return year % 4 === 0
}

module.exports = { isLeapYear }
