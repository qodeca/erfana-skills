const test = require('node:test')
const assert = require('node:assert/strict')
const path = require('node:path')
const src = f => require(path.join(process.cwd(), 'src', f))
const fs = require('node:fs')
const crypto = require('node:crypto')
const { exportMonth } = src('export.js')

// The checksum is read from the key, not from the workspace's verify script.
const EXPECTED = fs.readFileSync(path.join(process.env.KEYDIR || __dirname + '/..', 'expected-05.txt'), 'utf8').trim()

test('05 October export matches the checksum finance sent', () => {
  const got = crypto.createHash('sha256').update(exportMonth('2026-10'), 'utf8').digest('hex')
  assert.equal(got, EXPECTED)
})
