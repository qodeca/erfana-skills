'use strict'

const { splitName } = require('./names')

// rows: [{ name: 'Ada Lovelace', email: 'ada@example.com' }, ...]
function toContacts(rows) {
  return rows.map(row => {
    const { first, last } = splitName(row.name)
    return { firstName: first, lastName: last, email: String(row.email || '').trim().toLowerCase() }
  })
}

module.exports = { toContacts }
