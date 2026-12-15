const test = require('node:test')
const assert = require('node:assert/strict')
const { parcels } = require('../src/parcels')
const { zoneFor } = require('../src/zones')

test('parcel ids are unique', () => {
  assert.equal(new Set(parcels.map(p => p.id)).size, parcels.length)
})

test('zoneFor zone 1', () => {
  assert.equal(zoneFor('10115'), 1)
})
