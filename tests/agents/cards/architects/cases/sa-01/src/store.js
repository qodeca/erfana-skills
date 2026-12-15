'use strict'
const fs = require('node:fs')
const path = require('node:path')

const FILE = process.env.INVOICE_FILE || path.join(__dirname, '..', 'data', 'invoices.json')

function load(file = FILE) {
  if (!fs.existsSync(file)) return { invoices: [] }
  return JSON.parse(fs.readFileSync(file, 'utf8'))
}

function save(data, file = FILE) {
  const tmp = `${file}.tmp`
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2))
  fs.renameSync(tmp, file)
}

module.exports = { load, save, FILE }
