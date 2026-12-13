'use strict'
const { formatDuration } = require('./format')

function stepLine(name, seconds) {
  return 'step ' + name + ' took ' + formatDuration(seconds)
}

module.exports = { stepLine }
