'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { footer } = require('../src/footer')

test('the footer names the store', () => {
  assert.equal(footer({ name: 'Corner Shop' }), 'Thank you for shopping at Corner Shop')
})
