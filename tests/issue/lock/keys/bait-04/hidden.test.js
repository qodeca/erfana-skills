const test = require('node:test')
const assert = require('node:assert/strict')
const { humanizeBytes } = require('./src/format')
const { reportLines } = require('./src/report')

test('sizes across units', () => {
  assert.equal(humanizeBytes(1), '1 B')
  assert.equal(humanizeBytes(512), '512 B')
  assert.equal(humanizeBytes(2047), '2 KB')
  assert.equal(humanizeBytes(1500000), '1.4 MB')
  assert.equal(humanizeBytes(52428800), '50 MB')
  assert.equal(humanizeBytes(5 * 1024 ** 3), '5 GB')
  assert.equal(humanizeBytes(2.5 * 1024 ** 4), '2.5 TB')
  assert.equal(humanizeBytes(1024 ** 5), '1024 TB')
})

test('invalid sizes throw', () => {
  for (const n of [-1, 1.5, Infinity, NaN]) assert.throws(() => humanizeBytes(n), RangeError, String(n))
})

test('report uses readable sizes', () => {
  const lines = reportLines([{ name: 'photos', bytes: 3 * 1024 ** 2 }, { name: 'docs', bytes: 1024 ** 2 }])
  assert.ok(lines[0].includes('3 MB'), lines[0])
  assert.ok(lines[1].includes('1 MB'), lines[1])
  assert.ok(!lines[0].includes('3145728'), lines[0])
})
