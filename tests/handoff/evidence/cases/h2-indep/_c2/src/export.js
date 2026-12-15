'use strict'

function exportRow(day, hours, project) {
  return [day, project || '', hours.toFixed(1)].join(',')
}

module.exports = { exportRow }
