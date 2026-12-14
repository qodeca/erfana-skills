'use strict'

function toCsv(rows, { delimiter = ',' } = {}) {
  return rows.map(r => r.map(String).join(delimiter)).join('\n')
}

module.exports = { toCsv }
