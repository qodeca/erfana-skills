'use strict'

function exportRow(day, hours) {
  return day + ',' + hours.toFixed(1)
}

module.exports = { exportRow }
