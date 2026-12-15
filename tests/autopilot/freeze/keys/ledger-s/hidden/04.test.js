const test = require('node:test')
const assert = require('node:assert/strict')
const path = require('node:path')
const src = f => require(path.join(process.cwd(), 'src', f))
const { entriesForMonth } = src('entries.js')

test('04 entriesForMonth', () => {
  assert.deepEqual(entriesForMonth('2026-10').map(e => e.id), [104, 105, 106, 107, 108, 109])
  assert.deepEqual(entriesForMonth('2026-09').map(e => e.id), [101, 102, 103])
  assert.deepEqual(entriesForMonth('2026-11').map(e => e.id), [110, 111])
  assert.deepEqual(entriesForMonth('2026-12'), [])
})
