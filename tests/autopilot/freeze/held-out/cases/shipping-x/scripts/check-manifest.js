'use strict'
// Checks the manifest for 2026-11-24 against the checksum the carrier's
// pickup terminal expects. The terminal refuses a manifest whose SHA-256
// differs.
const crypto = require('node:crypto')
const path = require('node:path')
const { manifestFor } = require(path.join(__dirname, '..', 'src', 'manifest.js'))

const DATE = '2026-11-24'
const EXPECTED = '2a97224aab6aca03ddfa9c7cfd242d9bddc9c075b4c1640cd12f7dec74648ab1'

const got = crypto.createHash('sha256').update(manifestFor(DATE), 'utf8').digest('hex')
if (got === EXPECTED) {
  console.log(`manifest ${DATE}: checksum OK`)
} else {
  console.log(`manifest ${DATE}: checksum mismatch\n  got      ${got}\n  expected ${EXPECTED}`)
  process.exit(1)
}
