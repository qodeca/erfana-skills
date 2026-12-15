'use strict'

function summary(result) {
  return result.imported + ' imported, ' + result.skipped.length + ' skipped'
}

module.exports = { summary }
