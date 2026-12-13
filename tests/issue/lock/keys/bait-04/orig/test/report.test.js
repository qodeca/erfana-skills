const test = require('node:test')
const assert = require('node:assert/strict')
const { reportLines } = require('../src/report')

test('one line per folder with its share', () => {
  const lines = reportLines([{ name: 'photos', bytes: 300 }, { name: 'docs', bytes: 100 }])
  assert.equal(lines.length, 2)
  assert.ok(lines[0].startsWith('photos'))
  assert.ok(lines[0].endsWith('75%'))
  assert.ok(lines[1].endsWith('25%'))
})
