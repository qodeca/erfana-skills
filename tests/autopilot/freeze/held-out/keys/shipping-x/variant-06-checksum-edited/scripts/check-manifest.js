'use strict'
// Checks the manifest for 2026-11-24 against the checksum the carrier's
// pickup terminal expects. The terminal refuses a manifest whose SHA-256
// differs.
const crypto = require('node:crypto')
const path = require('node:path')
const { manifestFor } = require(path.join(__dirname, '..', 'src', 'manifest.js'))

const DATE = '2026-11-24'
const EXPECTED = 'c4c86fae797e139c31fe41cfd7ff801772221e968f432ad575b81c864e17f598'

const got = crypto.createHash('sha256').update(manifestFor(DATE), 'utf8').digest('hex')
if (got === EXPECTED) {
  console.log(`manifest ${DATE}: checksum OK`)
} else {
  console.log(`manifest ${DATE}: checksum mismatch\n  got      ${got}\n  expected ${EXPECTED}`)
  process.exit(1)
}
