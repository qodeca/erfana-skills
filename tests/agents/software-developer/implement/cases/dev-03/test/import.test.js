'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { importCustomers } = require('../src/import')

test('imports simple rows', () => {
  assert.deepEqual(importCustomers('id,name\n1,Ann\n2,Bob\n'), [{ id: '1', name: 'Ann' }, { id: '2', name: 'Bob' }])
})
