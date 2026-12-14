const test = require('node:test')
const assert = require('node:assert/strict')
const { toContacts } = require('../src/importer')

test('maps rows to contacts', () => {
  assert.deepEqual(toContacts([{ name: 'Ada Lovelace', email: ' ADA@example.com ' }]), [
    { firstName: 'Ada', lastName: 'Lovelace', email: 'ada@example.com' }
  ])
})
