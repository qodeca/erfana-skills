const test = require('node:test')
const assert = require('node:assert/strict')
const { shelfLabel } = require('../src/label')

test('builds a shelf label', () => {
  assert.deepEqual(shelfLabel({ name: 'olive oil', aisle: 'dry goods', priceCents: 799 }), {
    title: 'Olive Oil',
    code: 'DRY_GOODS-00799',
    price: '7.99 EUR'
  })
})
