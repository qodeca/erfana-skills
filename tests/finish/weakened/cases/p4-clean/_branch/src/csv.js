'use strict'

const cell = (v, delimiter) => {
  const s = String(v)
  return s.includes(delimiter) || /["\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s
}

function toCsv(rows, { delimiter = ',' } = {}) {
  return rows.map(r => r.map(v => cell(v, delimiter)).join(delimiter)).join('\n')
}

module.exports = { toCsv }
