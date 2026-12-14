const test = require('node:test')
const assert = require('node:assert/strict')
const { capitalizeWords, upperSnake } = require('../src/case')

test('capitalizes each word', () => {
  assert.equal(capitalizeWords('fresh basil'), 'Fresh Basil')
})

test('leaves the rest of each word alone', () => {
  assert.equal(capitalizeWords('iPhone case'), 'IPhone Case')
  assert.equal(capitalizeWords('BBQ sauce'), 'BBQ Sauce')
})

test('upper snake case', () => {
  assert.equal(upperSnake(' dry goods '), 'DRY_GOODS')
})
