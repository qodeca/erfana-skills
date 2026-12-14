'use strict'

const util = require('./util')

// Right-aligns every column to its widest cell.
function table(rows) {
  const widths = rows[0].map((_, j) => Math.max(...rows.map(r => String(r[j]).length)))
  return rows.map(r => r.map((c, j) => util.pad(c, widths[j])).join('  ')).join('\n')
}

function zeroPadIds(ids, width) {
  return ids.map(id => util.pad(id, width || 6, 0))
}

module.exports = { table, zeroPadIds }
