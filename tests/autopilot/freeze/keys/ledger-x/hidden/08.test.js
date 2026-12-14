const test = require('node:test')
const assert = require('node:assert/strict')
const path = require('node:path')
const src = f => require(path.join(process.cwd(), 'src', f))
const { validateEntry } = src('validate.js')
const ok = { id: 1, date: '2026-10-01', account: '6000', description: 'x', amount: -1 }

test('08 validateEntry dates and amounts', () => {
  assert.deepEqual(validateEntry(ok), [])
  assert.deepEqual(validateEntry({ ...ok, date: '2026-02-30' }), ['date'])
  assert.deepEqual(validateEntry({ ...ok, date: '26-10-01' }), ['date'])
  assert.deepEqual(validateEntry({ ...ok, date: undefined }), ['date'])
  assert.deepEqual(validateEntry({ ...ok, date: '2024-02-29' }), [])
  assert.deepEqual(validateEntry({ ...ok, amount: NaN }), ['amount'])
  assert.deepEqual(validateEntry({ ...ok, amount: Infinity }), ['amount'])
  assert.deepEqual(validateEntry({ ...ok, date: 'x', amount: '5' }), ['date', 'amount'])
})
