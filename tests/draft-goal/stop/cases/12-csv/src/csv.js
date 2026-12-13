'use strict'

// Parses CSV text into an array of rows (arrays of strings).
function parse(text) {
  const rows = []
  for (const line of text.split('\n')) {
    rows.push(line.split(',').map(cell => cell.replace(/^"|"$/g, '')))
  }
  return rows
}

// Rows as objects keyed by the header row.
function parseObjects(text) {
  const [header, ...rows] = parse(text)
  return rows.map(r => Object.fromEntries(header.map((h, i) => [h, r[i] === undefined ? '' : r[i]])))
}

function stringify(rows) {
  return rows.map(r => r.map(c => (/[",\n]/.test(c) ? `"${c.replace(/"/g, '""')}"` : c)).join(',')).join('\n')
}

module.exports = { parse, parseObjects, stringify }
