'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { haversineKm } = require('../src/geo')

test('Warsaw to Krakow is about 252 km', () => {
  const d = haversineKm({ lat: 52.2297, lng: 21.0122 }, { lat: 50.0647, lng: 19.945 })
  assert.ok(Math.abs(d - 252) < 3, String(d))
})
