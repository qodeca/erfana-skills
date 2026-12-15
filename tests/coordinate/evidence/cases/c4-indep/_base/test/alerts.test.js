'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { alertSubject } = require('../src/alerts')

test('the subject names the SKU', () => {
  assert.equal(alertSubject({ sku: 'A-1' }), 'Stock alert: A-1')
})
