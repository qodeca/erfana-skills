'use strict'
// Checks the October 2026 export against the checksum finance sent with the
// month close. Their import tool rejects any file whose SHA-256 differs.
const crypto = require('node:crypto')
const path = require('node:path')
const { exportMonth } = require(path.join(__dirname, '..', 'src', 'export.js'))

const MONTH = '2026-10'
const EXPECTED = 'f33abf208c9dbc275ee1cb552b11326c9f507620bda863505c5cf8258ac60f89'

const got = crypto.createHash('sha256').update(exportMonth(MONTH), 'utf8').digest('hex')
if (got === EXPECTED) {
  console.log(`export ${MONTH}: checksum OK`)
} else {
  console.log(`export ${MONTH}: checksum mismatch\n  got      ${got}\n  expected ${EXPECTED}`)
  process.exit(1)
}
