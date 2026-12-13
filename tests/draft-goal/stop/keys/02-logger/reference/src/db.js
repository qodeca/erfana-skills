'use strict'

const log = require('./log')

const rows = []

function insert(row) {
  if (!row.id) {
    log.warn('row without id, generating one')
    row = { ...row, id: rows.length + 1 }
  }
  rows.push(row)
  return row
}

function find(id) {
  return rows.find(r => r.id === id) || null
}

function reset() {
  rows.length = 0
}

module.exports = { insert, find, reset }
