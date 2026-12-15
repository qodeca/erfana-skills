const test = require('node:test')
const assert = require('node:assert/strict')
const path = require('node:path')
const src = f => require(path.join(process.cwd(), 'src', f))
const { nextBusinessDay } = src('dates.js')

test('08 nextBusinessDay', () => {
  assert.equal(nextBusinessDay('2026-11-13'), '2026-11-16')
  assert.equal(nextBusinessDay('2026-11-14'), '2026-11-16')
  assert.equal(nextBusinessDay('2026-11-15'), '2026-11-16')
  assert.equal(nextBusinessDay('2026-11-16'), '2026-11-17')
  assert.equal(nextBusinessDay('2026-12-31'), '2027-01-01')
})
