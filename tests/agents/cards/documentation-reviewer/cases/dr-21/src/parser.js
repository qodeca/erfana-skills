'use strict'

function parse(text, delimiter, { strict = false, maxRows = 100000 } = {}) {
  const rows = []
  for (const line of text.split(/\r?\n/)) {
    const cells = line.split(delimiter).map(c => c.trim())
    if (cells.every(c => c === '')) continue
    if (strict && rows.length && cells.length !== rows[0].length) {
      throw new Error(`row ${rows.length + 1} has ${cells.length} cells, expected ${rows[0].length}`)
    }
    rows.push(cells)
    if (rows.length > maxRows) throw new Error(`more than ${maxRows} rows`)
  }
  return rows
}

module.exports = { parse }
