'use strict'

function write(rows) {
  return rows.map(r => r.join(',')).join('\n') + '\n'
}

module.exports = { write }
