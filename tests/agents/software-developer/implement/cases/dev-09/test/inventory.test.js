'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { Inventory } = require('../src/inventory')

test('adding stock', () => {
  const inv = new Inventory()
  inv.add('A', 5)
  inv.add('A', 2)
  assert.equal(inv.onHand('A'), 7)
  assert.equal(inv.available('A'), 7)
  assert.equal(inv.onHand('B'), 0)
})
