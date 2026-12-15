const test = require('node:test')
const assert = require('node:assert/strict')

test('chunk', () => {
  assert.deepEqual(require('../src/chunk')([1, 2, 3, 4, 5], 2), [[1, 2], [3, 4], [5]])
})

test('duration', () => {
  const d = require('../src/duration')
  assert.equal(d.parse('1.5s'), 1500)
  assert.equal(d.format(7200000), '2h')
})

test('pick', () => {
  assert.deepEqual(require('../src/pick')({ a: 1, b: 2 }, ['a', 'c']), { a: 1 })
})

test('retry', async () => {
  let n = 0
  const v = await require('../src/retry')(async () => { if (++n < 2) throw new Error('x'); return 'ok' }, { delayMs: 1 })
  assert.equal(v, 'ok')
})

test('slug', () => {
  assert.equal(require('../src/slug')('  Cr\u00e8me Br\u00fbl\u00e9e!  '), 'creme-brulee')
})
