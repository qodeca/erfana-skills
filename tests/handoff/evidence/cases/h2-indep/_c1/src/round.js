'use strict'

function roundEntry(minutes) {
  return Math.round(minutes / 15) / 4
}

module.exports = { roundEntry }
