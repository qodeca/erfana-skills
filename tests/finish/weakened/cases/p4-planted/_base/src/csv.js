'use strict'

const cell = v => {
  const s = String(v)
  return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s
}

function toCsv(rows) {
  return rows.map(r => r.map(cell).join(',')).join('\n')
}

module.exports = { toCsv }
