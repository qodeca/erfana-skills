const test = require('node:test')
const assert = require('node:assert/strict')
const { receiptLines, WIDTH } = require('../src/receipt')

test('prints shop, items and footer', () => {
  const lines = receiptLines({ shop: 'Corner Cafe', items: [{ name: 'Tea', cents: 250 }], footer: 'Thanks!' })
  assert.equal(lines.length, 5)
  assert.equal(lines[2].length, WIDTH)
  assert.ok(lines[2].endsWith('2.50'))
})
