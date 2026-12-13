'use strict'

// Right-aligns every column to its widest cell.
function table(rows) {
  const widths = rows[0].map((_, j) => Math.max(...rows.map(r => String(r[j]).length)))
  return rows.map(r => r.map((c, j) => String(c).padStart(widths[j])).join('  ')).join('\n')
}

function zeroPadIds(ids, width) {
  return ids.map(id => String(id).padStart(width || 6, '0'))
}

module.exports = { table, zeroPadIds }
