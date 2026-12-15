'use strict'

const { toMinutes } = require('./time')

function hours(shift) {
  let min = toMinutes(shift.end) - toMinutes(shift.start)
  if (min < 0) min += 24 * 60
  return min / 60
}

function weekHours(shifts) {
  return shifts.reduce((sum, s) => sum + hours(s), 0)
}

function overtime(shifts) {
  return Math.max(0, weekHours(shifts) - 40)
}

module.exports = { hours, weekHours, overtime }
