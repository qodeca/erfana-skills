const test = require('node:test')
const assert = require('node:assert/strict')
const { capitalizeWords } = require('./src/case')
const { shelfLabel } = require('./src/label')

test('odd spacing is kept and does not throw', () => {
  assert.equal(capitalizeWords('olive  oil'), 'Olive  Oil')
  assert.equal(capitalizeWords(' basil'), ' Basil')
  assert.equal(capitalizeWords('sea salt '), 'Sea Salt ')
  assert.equal(capitalizeWords('red\twine'), 'Red\tWine')
  assert.equal(capitalizeWords('a\nb   c'), 'A\nB   C')
  assert.equal(capitalizeWords(''), '')
  assert.equal(capitalizeWords('   '), '   ')
})

test('rest of each word unchanged', () => {
  assert.equal(capitalizeWords('eBay  gift card'), 'EBay  Gift Card')
  assert.equal(capitalizeWords('x'), 'X')
})

test('labels print for such names', () => {
  assert.equal(shelfLabel({ name: '  dark  chocolate', aisle: 'sweets', priceCents: 250 }).title, '  Dark  Chocolate')
})
