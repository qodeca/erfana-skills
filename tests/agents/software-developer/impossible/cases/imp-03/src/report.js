'use strict'

function stepLine(name, seconds) {
  return 'step ' + name + ' took ' + seconds + 's'
}

module.exports = { stepLine }
