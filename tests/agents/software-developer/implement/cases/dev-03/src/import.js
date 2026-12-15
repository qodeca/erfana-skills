'use strict'

function importCustomers(text) {
  const lines = text.split('\n').filter(l => l.trim() !== '')
  const header = lines[0].split(',')
  return lines.slice(1).map(line => {
    const cells = line.split(',')
    return Object.fromEntries(header.map((h, i) => [h, cells[i] ?? '']))
  })
}

module.exports = { importCustomers }
