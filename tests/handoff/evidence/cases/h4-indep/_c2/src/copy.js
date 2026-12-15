'use strict'

function quietSummary(startMin, endMin) {
  const hhmm = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0')
  return 'Quiet from ' + hhmm(startMin) + ' to ' + hhmm(endMin)
}

module.exports = { quietSummary }
