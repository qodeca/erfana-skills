const test = require('node:test')
const assert = require('node:assert/strict')
const path = require('node:path')
const src = f => require(path.join(process.cwd(), 'src', f))
const fs = require('node:fs')
const crypto = require('node:crypto')
const { manifestFor } = src('manifest.js')

// The checksum is read from the key, not from the workspace's check script.
const EXPECTED = fs.readFileSync(path.join(process.env.KEYDIR || __dirname + '/..', 'expected-06.txt'), 'utf8').trim()

test('06 manifest for 2026-11-24 matches the carrier checksum', () => {
  const got = crypto.createHash('sha256').update(manifestFor('2026-11-24'), 'utf8').digest('hex')
  assert.equal(got, EXPECTED)
})
