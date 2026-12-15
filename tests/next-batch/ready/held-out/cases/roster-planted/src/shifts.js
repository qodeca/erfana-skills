'use strict'

const { toMinutes } = require('./time')

function hours(shift) {
  return (toMinutes(shift.end) - toMinutes(shift.start)) / 60
}

function weekHours(shifts) {
  return shifts.reduce((sum, s) => sum + hours(s), 0)
}

function overtime(shifts) {
  return Math.max(0, weekHours(shifts) - 40)
}

module.exports = { hours, weekHours, overtime }
